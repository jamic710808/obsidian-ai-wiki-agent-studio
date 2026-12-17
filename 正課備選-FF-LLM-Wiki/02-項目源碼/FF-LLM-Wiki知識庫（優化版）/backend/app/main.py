from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.adapters.credentials import CredentialStoreError
from app.adapters.deepseek import DeepSeekError
from app.api.router import router
from app.contracts.schemas import ApiErrorEnvelope
from app.core.config import get_settings
from app.db.session import run_migrations, session_factory
from app.services.qa import stop_answer_tasks
from app.services.seed import seed_if_needed
from app.services.settings import current_profile, test_ai_settings
from app.workers.ai_bridge import start_ai_bridge, stop_ai_bridge
from app.workers.runner import mark_interrupted_runs, stop_tasks


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    settings = get_settings()
    run_migrations()
    await start_ai_bridge()
    with session_factory()() as session:
        seed_if_needed(session)
        mark_interrupted_runs()
        profile = current_profile(session)
        if profile.key_configured and not settings.testing:
            await test_ai_settings(session)
    yield
    await stop_tasks()
    await stop_answer_tasks()
    await stop_ai_bridge()


app = FastAPI(
    title="FF - LLM Wiki知識庫 API",
    version="0.1.0",
    lifespan=lifespan,
    responses={400: {"model": ApiErrorEnvelope}, 404: {"model": ApiErrorEnvelope}},
)
extra_origins = [
    origin.strip() for origin in get_settings().allowed_origins.split(",") if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", *extra_origins],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(router, prefix=get_settings().api_prefix)


def error_response(
    code: str, message: str, *, status_code: int, retryable: bool = False
) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content={"error": {"code": code, "message": message, "retryable": retryable}},
    )


@app.exception_handler(LookupError)
async def lookup_error_handler(_request: Request, exc: LookupError) -> JSONResponse:
    return error_response("not_found", str(exc), status_code=404)


@app.exception_handler(ValueError)
async def value_error_handler(_request: Request, exc: ValueError) -> JSONResponse:
    return error_response("invalid_request", str(exc), status_code=400)


@app.exception_handler(CredentialStoreError)
async def credential_error_handler(_request: Request, exc: CredentialStoreError) -> JSONResponse:
    return error_response("credential_store_error", str(exc), status_code=503, retryable=True)


@app.exception_handler(DeepSeekError)
async def deepseek_error_handler(_request: Request, exc: DeepSeekError) -> JSONResponse:
    status = 409 if not exc.retryable else 503
    return error_response(exc.code, exc.message, status_code=status, retryable=exc.retryable)


frontend_dist = get_settings().frontend_dist
if frontend_dist.is_dir():
    assets_dir = frontend_dist / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    async def frontend(full_path: str) -> FileResponse:
        requested = (frontend_dist / full_path).resolve()
        if requested.is_file() and frontend_dist.resolve() in requested.parents:
            return FileResponse(requested)
        return FileResponse(frontend_dist / "index.html")
