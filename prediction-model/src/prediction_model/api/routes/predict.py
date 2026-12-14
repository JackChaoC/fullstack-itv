from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException

from prediction_model.core.dependencies import get_prediction_service
from prediction_model.schemas.predict import (
    BatchPredictionResponse,
    HouseFeatures,
    SinglePredictionResponse,
)
from prediction_model.services.prediction import PredictionService

router = APIRouter(tags=["Prediction"])


@router.post(
    "/predict",
    response_model=SinglePredictionResponse | BatchPredictionResponse,
    summary="Predict housing price (single or batch)",
)
async def predict_price(
    payload: HouseFeatures | list[HouseFeatures],
    service: Annotated[PredictionService, Depends(get_prediction_service)],
) -> SinglePredictionResponse | BatchPredictionResponse:
    if isinstance(payload, list):
        if not payload:
            raise HTTPException(status_code=422, detail="Batch input list cannot be empty")
        preds = service.predict(payload)
        return BatchPredictionResponse(predictions=preds)

    preds = service.predict([payload])
    return SinglePredictionResponse(predicted_price=preds[0])
