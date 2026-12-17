from __future__ import annotations

from datetime import UTC, datetime
from urllib.parse import urlparse

import httpx
from sqlalchemy.orm import Session

from app.adapters.ai_client import BridgeAIClient
from app.adapters.credentials import CredentialStoreError, credential_store
from app.adapters.deepseek import DeepSeekClient, DeepSeekError
from app.core.config import get_settings
from app.db.models import AppPreference, ModelProfile
from app.services.knowledge import appearance_view, model_profile_view
from app.workers.ai_bridge import bridge_available_locally, bridge_base_url, bridge_token

PROVIDER_DISPLAY_NAMES = {
    "openai-codex": "ChatGPT Plus／Pro · Codex 訂閱",
    "google-ai-ultra": "Google AI Ultra 訂閱",
    "github-copilot": "GitHub Copilot 訂閱",
    "kimi-coding": "Kimi Coding 訂閱",
    "openai": "OpenAI API",
    "anthropic": "Anthropic API",
    "google": "Google Gemini API",
    "deepseek": "DeepSeek API",
    "xai": "xAI Grok",
    "openrouter": "OpenRouter API",
    "moonshotai": "Moonshot AI / Kimi API",
    "zai": "Z.ai / GLM API",
    "qwen-token-plan": "通義千問 Qwen API",
    "mistral": "Mistral API",
    "groq": "Groq API",
    "custom": "自訂相容模型",
}


def _bridge_headers() -> dict[str, str]:
    headers = {"Content-Type": "application/json"}
    token = bridge_token()
    if token:
        headers["X-Bridge-Token"] = token
    return headers


def _is_loopback_url(value: str) -> bool:
    try:
        parsed = urlparse(value)
        return parsed.hostname in {"127.0.0.1", "localhost", "::1", "[::1]"}
    except ValueError:
        return False


def _profile_to_bridge_config(profile: ModelProfile) -> dict:
    return {
        "authType": profile.auth_type or "api_key",
        "providerId": profile.provider_id or "deepseek",
        "modelId": profile.model_id,
        "baseUrl": profile.base_url or "",
        "protocol": profile.protocol or "openai-completions",
        "reasoning": profile.reasoning_effort or "medium",
    }


async def _bridge_get(path: str, params: dict | None = None) -> dict:
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(20, connect=5)) as client:
            response = await client.get(
                f"{bridge_base_url()}{path}", headers=_bridge_headers(), params=params
            )
    except httpx.HTTPError as exc:
        raise DeepSeekError("ai_bridge_unreachable", "本地 pi-ai 服務尚未啟動或連線中斷") from exc
    payload = response.json() if response.content else {}
    if response.status_code >= 400:
        err = payload.get("error") or {}
        raise DeepSeekError(
            err.get("code") or "ai_bridge_error",
            err.get("message") or "AI 服務橋接器返回錯誤",
            retryable=bool(err.get("retryable", True)),
        )
    return payload


async def _bridge_post(path: str, body: dict) -> dict:
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(40, connect=5)) as client:
            response = await client.post(
                f"{bridge_base_url()}{path}", headers=_bridge_headers(), json=body
            )
    except httpx.TimeoutException as exc:
        raise DeepSeekError("ai_timeout", "模型服務請求逾時，請稍後重試") from exc
    except httpx.HTTPError as exc:
        raise DeepSeekError("ai_bridge_unreachable", "本地 pi-ai 服務尚未啟動或連線中斷") from exc
    payload = response.json() if response.content else {}
    if response.status_code >= 400:
        err = payload.get("error") or {}
        raise DeepSeekError(
            err.get("code") or "ai_bridge_error",
            err.get("message") or "AI 服務橋接器返回錯誤",
            retryable=bool(err.get("retryable", True)),
        )
    return payload


def current_profile(session: Session) -> ModelProfile:
    preference = session.get(AppPreference, "default")
    profile_id = preference.default_model_profile_id if preference else "deepseek-default"
    profile = session.get(ModelProfile, profile_id)
    if not profile:
        raise LookupError("模型配置不存在")
    return profile


def get_deepseek_settings(session: Session) -> dict:
    return model_profile_view(current_profile(session))


def update_deepseek_settings(session: Session, payload: dict) -> dict:
    profile = current_profile(session)
    name = str(payload.get("name", "")).strip()
    base_url = str(payload.get("baseUrl", "")).strip().rstrip("/")
    model_id = str(payload.get("modelId", "")).strip()
    if not name or not base_url or not model_id:
        raise ValueError("配置名稱、服務地址和模型標識不能為空")
    parsed = urlparse(base_url)
    if parsed.scheme != "https" or not parsed.netloc:
        raise ValueError("DeepSeek 服務地址必須是有效的 HTTPS 地址")
    profile.name = name
    profile.auth_type = "api_key"
    profile.provider_id = "deepseek"
    profile.base_url = base_url
    profile.model_id = model_id
    api_key = str(payload.get("apiKey", "")).strip()
    if api_key:
        if len(api_key) < 16:
            raise ValueError("API 憑據格式不完整")
        try:
            profile.credential_ref = credential_store.set(profile.profile_id, api_key)
        except CredentialStoreError:
            raise
        profile.key_configured = True
    profile.status = "untested" if profile.key_configured else "incomplete"
    profile.last_error = None
    profile.last_tested_at = None
    profile.last_latency_ms = None
    session.commit()
    return model_profile_view(profile)


def get_client(
    session: Session, *, require_available: bool = True
) -> tuple[ModelProfile, BridgeAIClient | DeepSeekClient]:
    profile = current_profile(session)
    if require_available and profile.status != "available":
        raise DeepSeekError("deepseek_not_ready", "模型尚未通過連線測試", retryable=False)

    if bridge_available_locally():
        return profile, BridgeAIClient(_profile_to_bridge_config(profile))

    # 測試模式或未啟用 Node Sidecar 時維持既有 DeepSeekClient 相容路徑
    key = credential_store.get(profile.credential_ref)
    if not key:
        profile.status = "incomplete"
        profile.key_configured = False
        session.commit()
        raise DeepSeekError("deepseek_missing_key", "模型 API 憑據尚未配置", retryable=False)
    return profile, DeepSeekClient(profile.base_url, profile.model_id, key)


async def test_deepseek_settings(session: Session) -> dict:
    return await test_ai_settings(session)


def _fallback_catalog(profile: ModelProfile) -> dict:
    return {
        "providers": [
            {
                "id": "deepseek",
                "name": "DeepSeek API",
                "apiKey": True,
                "oauth": False,
                "subscription": False,
                "loginLabel": "帳號登入",
                "configured": profile.key_configured and profile.provider_id == "deepseek",
                "credentialType": "api_key" if profile.key_configured else None,
                "models": [
                    {"id": "deepseek-flash", "name": "DeepSeek V4.1 Flash", "image": True, "reasoning": True},
                    {"id": "deepseek-v4-pro", "name": "DeepSeek V4 Pro", "image": False, "reasoning": True},
                ],
            }
        ],
        "customConfigured": False,
        "allowLocalCustom": get_settings().allow_local_custom,
        "pendingCodex": None,
        "libraryVersion": "1.10.0",
        "bridgeReady": False,
    }


async def get_ai_settings(session: Session) -> dict:
    profile = current_profile(session)
    if bridge_available_locally():
        try:
            catalog = await _bridge_get("/catalog")
            catalog["bridgeReady"] = True
            # 若後端 Vault 已保存當前供應商憑證，同步更新狀態指示
            active_provider = next(
                (p for p in catalog.get("providers", []) if p["id"] == profile.provider_id),
                None,
            )
            cred_ok = (
                bool(catalog.get("customConfigured"))
                or (profile.provider_id == "custom" and get_settings().allow_local_custom and _is_loopback_url(profile.base_url))
                if profile.provider_id == "custom"
                else bool(active_provider and active_provider.get("configured") and active_provider.get("credentialType") == profile.auth_type)
            )
            if cred_ok != profile.key_configured:
                profile.key_configured = cred_ok
                if not cred_ok:
                    profile.status = "incomplete"
                elif profile.status == "incomplete":
                    profile.status = "untested"
                session.commit()
        except DeepSeekError:
            catalog = _fallback_catalog(profile)
    else:
        catalog = _fallback_catalog(profile)

    return {
        "profile": model_profile_view(profile),
        "catalog": catalog,
    }


async def update_ai_settings(session: Session, payload: dict) -> dict:
    profile = current_profile(session)
    auth_type = "oauth" if payload.get("authType") == "oauth" else "api_key"
    provider_id = str(payload.get("providerId", "")).strip()
    model_id = str(payload.get("modelId", "")).strip()
    protocol = str(payload.get("protocol") or "openai-completions").strip()
    reasoning = str(payload.get("reasoning") or "medium").strip()
    base_url = str(payload.get("baseUrl") or "").strip().rstrip("/")
    api_key = str(payload.get("apiKey") or "").strip()

    if not provider_id or not model_id:
        raise ValueError("請選擇模型供應商與模型識別碼")

    bridge_result = await _bridge_post(
        "/save",
        {
            "config": {
                "authType": auth_type,
                "providerId": provider_id,
                "modelId": model_id,
                "baseUrl": base_url,
                "protocol": protocol,
                "reasoning": reasoning,
                "apiKey": api_key,
            }
        },
    )

    normalized_url = bridge_result.get("normalizedBaseUrl") or base_url
    profile.name = (
        str(payload.get("name") or "").strip()
        or PROVIDER_DISPLAY_NAMES.get(provider_id, provider_id)
    )
    profile.auth_type = auth_type
    profile.provider_id = provider_id
    profile.model_id = model_id
    profile.base_url = normalized_url
    profile.protocol = protocol
    profile.reasoning_effort = reasoning

    if auth_type == "api_key" and api_key:
        profile.credential_ref = f"vault:{provider_id}"
        profile.key_configured = True
    elif auth_type == "oauth":
        profile.credential_ref = f"vault:{provider_id}"
        profile.key_configured = True
    else:
        keyless = (
            provider_id == "custom"
            and get_settings().allow_local_custom
            and _is_loopback_url(normalized_url)
        )
        catalog = bridge_result.get("catalog") or {}
        if provider_id == "custom":
            profile.key_configured = bool(catalog.get("customConfigured")) or keyless
        else:
            matched = next(
                (p for p in catalog.get("providers", []) if p["id"] == provider_id), None
            )
            profile.key_configured = bool(matched and matched.get("configured"))

    profile.status = "untested" if profile.key_configured else "incomplete"
    profile.last_error = None
    profile.last_tested_at = None
    profile.last_latency_ms = None
    session.commit()

    catalog = bridge_result.get("catalog") or {}
    catalog["bridgeReady"] = True
    return {
        "profile": model_profile_view(profile),
        "catalog": catalog,
    }


async def test_ai_settings(session: Session) -> dict:
    profile = current_profile(session)
    try:
        if bridge_available_locally():
            client = BridgeAIClient(_profile_to_bridge_config(profile))
            result = await client.test_connection()
            available = bool(result.get("available"))
            latency = result.get("latencyMs")
            msg = result.get("message") or ("模型連線可用" if available else "連線測試失敗")
        else:
            _, legacy_client = get_client(session, require_available=False)
            result = await legacy_client.test_connection()
            available = bool(result.get("available"))
            latency = result.get("latencyMs")
            msg = "模型連線可用" if available else "當前模型標識不在服務返回的可用模型列表中"

        profile.status = "available" if available else "unavailable"
        profile.last_error = None if available else msg
        profile.last_latency_ms = latency
        profile.last_tested_at = datetime.now(UTC)
        session.commit()
        return {
            **model_profile_view(profile),
            "available": available,
            "message": msg,
        }
    except DeepSeekError as exc:
        profile.status = "unavailable" if profile.key_configured else "incomplete"
        profile.last_error = exc.message
        profile.last_tested_at = datetime.now(UTC)
        profile.last_latency_ms = None
        session.commit()
        return {
            **model_profile_view(profile),
            "available": False,
            "message": exc.message,
            "error": {"code": exc.code, "retryable": exc.retryable},
        }


async def logout_ai_provider(session: Session, provider_id: str) -> dict:
    result = await _bridge_post("/logout", {"providerId": provider_id})
    profile = current_profile(session)
    if profile.provider_id == provider_id:
        profile.key_configured = False
        profile.status = "incomplete"
        profile.last_error = None
        profile.last_tested_at = None
        profile.last_latency_ms = None
        session.commit()
    catalog = result.get("catalog") or {}
    catalog["bridgeReady"] = True
    return {"profile": model_profile_view(profile), "catalog": catalog}


async def codex_start() -> dict:
    return await _bridge_post("/codex/start", {})


async def codex_poll(session: Session, flow_id: str) -> dict:
    result = await _bridge_post("/codex/poll", {"flowId": flow_id})
    if result.get("status") == "connected":
        profile = current_profile(session)
        if profile.provider_id == "openai-codex":
            profile.auth_type = "oauth"
            profile.key_configured = True
            profile.credential_ref = "vault:openai-codex"
            if profile.status == "incomplete":
                profile.status = "untested"
            session.commit()
    return result


async def codex_cancel(flow_id: str) -> dict:
    return await _bridge_post("/codex/cancel", {"flowId": flow_id})


async def oauth_start(provider_id: str, return_url: str | None) -> dict:
    return await _bridge_post("/oauth/start", {"providerId": provider_id, "returnUrl": return_url})


async def oauth_status(session: Session, session_id: str) -> dict:
    result = await _bridge_get("/oauth/status", params={"id": session_id})
    if result.get("status") == "complete":
        profile = current_profile(session)
        if profile.provider_id == result.get("providerId"):
            profile.auth_type = "oauth"
            profile.key_configured = True
            profile.credential_ref = f"vault:{profile.provider_id}"
            if profile.status == "incomplete":
                profile.status = "untested"
            session.commit()
    return result


async def oauth_reply(session_id: str, prompt_id: str, value: str) -> dict:
    return await _bridge_post(
        "/oauth/reply", {"id": session_id, "promptId": prompt_id, "value": value}
    )


async def oauth_cancel(session_id: str) -> dict:
    return await _bridge_post("/oauth/cancel", {"id": session_id})


def get_appearance(session: Session) -> dict:
    return appearance_view(session.get(AppPreference, "default"))


def update_appearance(session: Session, payload: dict) -> dict:
    preference = session.get(AppPreference, "default")
    if not preference:
        preference = AppPreference(preference_id="default")
        session.add(preference)
    theme = payload.get("themePreference")
    if theme not in {"system", "light", "dark"}:
        raise ValueError("主題偏好必須是跟隨系統、淺色或深色")
    preference.theme_preference = theme
    preference.reduce_motion = bool(payload.get("reduceMotion", False))
    session.commit()
    return appearance_view(preference)
