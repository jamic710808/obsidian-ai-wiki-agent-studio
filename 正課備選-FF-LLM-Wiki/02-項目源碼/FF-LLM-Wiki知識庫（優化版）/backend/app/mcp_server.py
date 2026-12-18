"""FF - LLM Wiki知識庫 Stdio 模式 MCP Server 進入點（python -m app.mcp_server）。"""

from __future__ import annotations

import contextlib
import json
import sys

from app.db.session import run_migrations, session_factory
from app.mcp.protocol import handle_jsonrpc


def run_stdio_server() -> None:
    """持續從 stdin 讀取換行分隔之 JSON-RPC 2.0 訊息並將結果寫至 stdout。"""
    # 強制將初始化階段可能產生的標準輸出導向 stderr，確保 stdout 純淨符合 MCP Stdio 協定
    with contextlib.redirect_stdout(sys.stderr):
        run_migrations()

    stdin = sys.stdin
    stdout = sys.stdout

    for raw_line in stdin:
        line = raw_line.strip()
        if not line:
            continue
        try:
            payload = json.loads(line)
        except json.JSONDecodeError:
            err = {
                "jsonrpc": "2.0",
                "id": None,
                "error": {"code": -32700, "message": "無法解析 JSON 請求"},
            }
            stdout.write(json.dumps(err, ensure_ascii=False) + "\n")
            stdout.flush()
            continue

        with session_factory()() as session:
            response = handle_jsonrpc(session, payload)

        if response is not None:
            stdout.write(json.dumps(response, ensure_ascii=False) + "\n")
            stdout.flush()


if __name__ == "__main__":
    run_stdio_server()
