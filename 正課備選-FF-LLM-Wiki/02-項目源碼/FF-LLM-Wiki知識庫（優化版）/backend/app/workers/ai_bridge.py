from __future__ import annotations

import asyncio
import os
import secrets
import shutil
import subprocess
from pathlib import Path

import httpx

from app.core.config import get_settings

_process: subprocess.Popen[bytes] | None = None
_runtime_token: str = ""
_runtime_url: str = ""


def bridge_base_url() -> str:
    settings = get_settings()
    if settings.ai_bridge_url:
        return settings.ai_bridge_url.rstrip("/")
    if _runtime_url:
        return _runtime_url
    return f"http://{settings.ai_bridge_host}:{settings.ai_bridge_port}"


def bridge_token() -> str:
    settings = get_settings()
    return settings.ai_bridge_token or _runtime_token


def bridge_available_locally() -> bool:
    settings = get_settings()
    return bool(settings.ai_bridge_url) or (_process is not None and _process.poll() is None)


async def start_ai_bridge() -> None:
    """啟動本地 pi-ai Node Sidecar 服務（若設定了外部橋接網址或處於測試模式則跳過）。"""
    global _process, _runtime_token, _runtime_url
    settings = get_settings()
    if settings.testing or settings.ai_bridge_url:
        return
    if _process is not None and _process.poll() is None:
        return

    bridge_dir: Path = settings.ai_bridge_dir
    entry = bridge_dir / "server.mjs"
    if not entry.is_file() or not (bridge_dir / "node_modules").is_dir():
        return
    node_exe = shutil.which("node")
    if not node_exe:
        return

    _runtime_token = settings.ai_bridge_token or secrets.token_hex(24)
    _runtime_url = f"http://{settings.ai_bridge_host}:{settings.ai_bridge_port}"

    env = os.environ.copy()
    env["LMWK_AI_VAULT_DIR"] = str(settings.ai_vault_dir.resolve())
    env["LMWK_AI_BRIDGE_HOST"] = settings.ai_bridge_host
    env["LMWK_AI_BRIDGE_PORT"] = str(settings.ai_bridge_port)
    env["LMWK_AI_BRIDGE_TOKEN"] = _runtime_token
    env["LMWK_ALLOW_LOCAL_CUSTOM"] = "true" if settings.allow_local_custom else "false"
    if settings.allowed_origins:
        env["LMWK_ALLOWED_ORIGINS"] = settings.allowed_origins
    if settings.deepseek_api_key:
        env["DEEPSEEK_API_KEY"] = settings.deepseek_api_key

    _process = subprocess.Popen(
        [node_exe, str(entry)],
        cwd=str(bridge_dir),
        env=env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
    )

    # 等待健康檢查端點就緒（最多約 6 秒）
    async with httpx.AsyncClient(timeout=2) as client:
        for _ in range(24):
            if _process.poll() is not None:
                break
            try:
                resp = await client.get(f"{_runtime_url}/health")
                if resp.status_code == 200:
                    return
            except httpx.HTTPError:
                pass
            await asyncio.sleep(0.25)


async def stop_ai_bridge() -> None:
    global _process
    if _process is None:
        return
    if _process.poll() is None:
        _process.terminate()
        try:
            await asyncio.to_thread(_process.wait, 3)
        except subprocess.TimeoutExpired:
            _process.kill()
    _process = None
