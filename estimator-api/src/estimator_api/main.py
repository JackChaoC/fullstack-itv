from contextlib import asynccontextmanager

import httpx
import uvicorn
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from estimator_api.api.router import api_router
from estimator_api.dependencies.config import settings
from estimator_api.services.history_store import HistoryStore
from estimator_api.services.ml_client import (
    MLServiceBadResponseError,
    MLServiceUnavailableError,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    http_client = httpx.AsyncClient(timeout=settings.ml_timeout_seconds)
    history_store = HistoryStore(
        db_path=settings.db_path,
        db_backend=settings.db_backend,
        mysql_host=settings.mysql_host,
        mysql_port=settings.mysql_port,
        mysql_user=settings.mysql_user,
        mysql_password=settings.mysql_password,
        mysql_database=settings.mysql_database,
    )
    history_store.init()

    app.state.http_client = http_client
    app.state.history_store = history_store
    try:
        yield
    finally:
        await http_client.aclose()
        history_store.close()
        app.state.http_client = None
        app.state.history_store = None


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.app_name,
        version=settings.version,
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.cors_origins),
        allow_credentials="*" not in settings.cors_origins,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(MLServiceUnavailableError)
    async def ml_unavailable_handler(
        _request: Request,
        exc: MLServiceUnavailableError,
    ) -> JSONResponse:
        return JSONResponse(status_code=503, content={"detail": str(exc)})

    @app.exception_handler(MLServiceBadResponseError)
    async def ml_bad_response_handler(
        _request: Request,
        exc: MLServiceBadResponseError,
    ) -> JSONResponse:
        return JSONResponse(status_code=502, content={"detail": str(exc)})

    app.include_router(api_router, prefix=settings.api_prefix)
    return app


app = create_app()


def main() -> None:
    uvicorn.run(
        "estimator_api.main:app",
        host=settings.host,
        port=settings.port,
        reload=False,
    )


if __name__ == "__main__":
    main()
