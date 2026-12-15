from fastapi import APIRouter

from estimator_api.dependencies.config import settings
from estimator_api.dependencies.dependencies import MLClientDep
from estimator_api.schemas.health import HealthResponse

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse, summary="Health check")
async def health_check(ml_client: MLClientDep) -> HealthResponse:
    ml_reachable = await ml_client.check_health()
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.version,
        ml_model_reachable=ml_reachable,
        ml_model_url=settings.ml_model_url,
    )
