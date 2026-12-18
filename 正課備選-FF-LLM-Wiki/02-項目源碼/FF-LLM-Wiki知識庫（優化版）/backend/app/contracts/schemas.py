from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class ConversationCreate(BaseModel):
    contextKnowledgeIds: list[str] = Field(default_factory=list, max_length=20)


class QuestionCreate(BaseModel):
    question: str = Field(min_length=1, max_length=4000)


class DeepSeekSettingsUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    baseUrl: str = Field(min_length=8, max_length=500)
    modelId: str = Field(min_length=1, max_length=160)
    apiKey: str | None = Field(default=None, max_length=500)


class AISettingsUpdate(BaseModel):
    authType: Literal["oauth", "api_key"]
    providerId: str = Field(min_length=1, max_length=80)
    modelId: str = Field(min_length=1, max_length=200)
    name: str | None = Field(default=None, max_length=160)
    baseUrl: str | None = Field(default="", max_length=500)
    protocol: Literal["openai-completions", "openai-responses", "anthropic-messages"] = (
        "openai-completions"
    )
    reasoning: Literal["low", "medium", "high"] = "medium"
    apiKey: str | None = Field(default=None, max_length=8192)


class LogoutProviderRequest(BaseModel):
    providerId: str = Field(min_length=1, max_length=80)


class CodexPollRequest(BaseModel):
    flowId: str = Field(min_length=1, max_length=128)


class OAuthStartRequest(BaseModel):
    providerId: str = Field(min_length=1, max_length=80)
    returnUrl: str | None = Field(default=None, max_length=2000)


class OAuthReplyRequest(BaseModel):
    id: str = Field(min_length=1, max_length=128)
    promptId: str = Field(min_length=1, max_length=128)
    value: str = Field(min_length=1, max_length=8192)


class OAuthCancelRequest(BaseModel):
    id: str = Field(min_length=1, max_length=128)


class AppearanceUpdate(BaseModel):
    themePreference: Literal["system", "light", "dark"]
    reduceMotion: bool = False


class WorkspaceCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    description: str = Field(default="", max_length=500)
    domainTemplate: Literal["general", "retail"] = "general"
    activate: bool = True


class WorkspaceUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    description: str = Field(default="", max_length=500)


class WorkspaceDeleteRequest(BaseModel):
    confirmName: str = Field(min_length=1, max_length=120)


class UrlImportRequest(BaseModel):
    url: str = Field(min_length=8, max_length=2000)
    title: str | None = Field(default=None, max_length=240)


class AnswerDistillRequest(BaseModel):
    title: str | None = Field(default=None, max_length=240)
    domain: str | None = Field(default=None, max_length=64)
    summary: str | None = Field(default=None, max_length=600)
    markdown: str | None = Field(default=None, max_length=40000)
    publishImmediately: bool = True


class ContradictionCheckRequest(BaseModel):
    maxPairs: int = Field(default=10, ge=1, le=20)


class ApiErrorDetail(BaseModel):
    code: str
    message: str
    retryable: bool = False
    objectId: str | None = None


class ApiErrorEnvelope(BaseModel):
    error: ApiErrorDetail
