from fastapi import APIRouter, HTTPException

from estimator_api.dependencies.dependencies import EstimatorServiceDep
from estimator_api.schemas.estimator import (
    CompareRequest,
    CompareResponse,
    DeleteHistoryResponse,
    EstimateRequest,
    EstimateResponse,
    HistoryListResponse,
)
from estimator_api.schemas.model_info import ModelInfoResponse

router = APIRouter(prefix="/api/estimator", tags=["Estimator"])


@router.get(
    "/model-info",
    response_model=ModelInfoResponse,
    summary="Get prediction model coefficients and metrics",
)
async def get_model_info(service: EstimatorServiceDep) -> ModelInfoResponse:
    return await service.get_model_info()


@router.post(
    "/estimate",
    response_model=EstimateResponse,
    summary="Estimate property value and save to history",
)
async def estimate_property(
    payload: EstimateRequest,
    service: EstimatorServiceDep,
) -> EstimateResponse:
    return await service.estimate(payload)


@router.post(
    "/compare",
    response_model=CompareResponse,
    summary="Compare 2 to 5 properties side by side",
)
async def compare_properties(
    payload: CompareRequest,
    service: EstimatorServiceDep,
) -> CompareResponse:
    return await service.compare(payload)


@router.get(
    "/history",
    response_model=HistoryListResponse,
    summary="List saved estimation history (newest first)",
)
async def list_history(service: EstimatorServiceDep) -> HistoryListResponse:
    return service.list_history()


@router.delete(
    "/history",
    response_model=DeleteHistoryResponse,
    summary="Clear all estimation history",
)
async def clear_history(service: EstimatorServiceDep) -> DeleteHistoryResponse:
    deleted = service.clear_history()
    return DeleteHistoryResponse(deleted=deleted)


@router.delete(
    "/history/{item_id}",
    response_model=DeleteHistoryResponse,
    summary="Delete a single estimation history entry",
)
async def delete_history_item(
    item_id: str,
    service: EstimatorServiceDep,
) -> DeleteHistoryResponse:
    deleted = service.delete_history_item(item_id)
    if not deleted:
        raise HTTPException(status_code=404, detail=f"History item '{item_id}' not found")
    return DeleteHistoryResponse(deleted=1)
