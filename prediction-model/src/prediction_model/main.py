from contextlib import asynccontextmanager

from fastapi import FastAPI

from prediction_model.api.router import api_router
from prediction_model.core.config import settings
from prediction_model.services.prediction import PredictionService


@asynccontextmanager
async def lifespan(app: FastAPI):
    service = PredictionService()
    service.train()
    app.state.prediction_service = service
    yield
    app.state.prediction_service = None


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.app_name,
        version=settings.version,
        lifespan=lifespan,
    )
    app.include_router(api_router, prefix=settings.api_prefix)
    return app


app = create_app()
