from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
REPO_ROOT = BACKEND_DIR.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=REPO_ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "FF - LLM Wiki知識庫"
    api_prefix: str = "/api/v1"
    data_dir: Path = Field(default=REPO_ROOT / "data", alias="LMWK_DATA_DIR")
    fixture_dir: Path = Field(
        default=REPO_ROOT / "fixtures" / "enterprise-customer-service",
        alias="LMWK_FIXTURE_DIR",
    )
    frontend_dist: Path = Field(default=REPO_ROOT / "frontend" / "dist")
    ai_bridge_dir: Path = Field(default=REPO_ROOT / "ai-bridge", alias="LMWK_AI_BRIDGE_DIR")
    ai_bridge_url: str = Field(default="", alias="LMWK_AI_BRIDGE_URL")
    ai_bridge_host: str = Field(default="127.0.0.1", alias="LMWK_AI_BRIDGE_HOST")
    ai_bridge_port: int = Field(default=8766, alias="LMWK_AI_BRIDGE_PORT")
    ai_bridge_token: str = Field(default="", alias="LMWK_AI_BRIDGE_TOKEN")
    allow_local_custom: bool = Field(default=True, alias="LMWK_ALLOW_LOCAL_CUSTOM")
    allowed_origins: str = Field(default="", alias="LMWK_ALLOWED_ORIGINS")
    max_upload_bytes: int = 50 * 1024 * 1024
    deepseek_api_key: str = Field(default="", alias="DEEPSEEK_API_KEY")
    deepseek_base_url: str = Field(default="https://api.deepseek.com", alias="DEEPSEEK_BASE_URL")
    deepseek_model: str = Field(default="deepseek-v4-pro", alias="DEEPSEEK_MODEL")
    testing: bool = Field(default=False, alias="LMWK_TESTING")

    @property
    def database_url(self) -> str:
        return f"sqlite:///{(self.data_dir / 'app.db').resolve()}"

    @property
    def ai_vault_dir(self) -> Path:
        return self.data_dir / "ai-vault"


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.data_dir.mkdir(parents=True, exist_ok=True)
    return settings


def reset_settings() -> None:
    get_settings.cache_clear()
