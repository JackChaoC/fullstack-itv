from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI

from prediction_model.api.router import api_router
from prediction_model.dependencies.config import settings
from prediction_model.services.prediction import load_or_train_model


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.model_artifact = load_or_train_model()
    try:
        yield
    finally:
        app.state.model_artifact = None


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.app_name,
        version=settings.version,
        lifespan=lifespan,
    )
    app.include_router(api_router, prefix=settings.api_prefix)
    return app


app = create_app()


def main() -> None:
    uvicorn.run(
        "prediction_model.main:app",
        host=settings.host,
        port=settings.port,
        reload=False,
    )


if __name__ == "__main__":
    main()
