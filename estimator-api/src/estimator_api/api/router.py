from fastapi import APIRouter

from estimator_api.api.routes.estimator import router as estimator_router
from estimator_api.api.routes.health import router as health_router

api_router = APIRouter()
api_router.include_router(health_router)
api_router.include_router(estimator_router)
