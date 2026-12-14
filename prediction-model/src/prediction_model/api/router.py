from fastapi import APIRouter

from prediction_model.api.routes.health import router as health_router
from prediction_model.api.routes.predict import router as predict_router

api_router = APIRouter()
api_router.include_router(health_router)
api_router.include_router(predict_router)
