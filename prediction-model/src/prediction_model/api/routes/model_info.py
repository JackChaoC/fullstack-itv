from fastapi import APIRouter

from prediction_model.dependencies.dependencies import PredictionServiceDep
from prediction_model.schemas.model_info import ModelInfoResponse

router = APIRouter(tags=["Model Info"])


@router.get(
    "/model-info",
    response_model=ModelInfoResponse,
    summary="Get model coefficients and performance metrics",
)
async def model_info(service: PredictionServiceDep) -> ModelInfoResponse:
    return ModelInfoResponse(**service.get_model_info())
