from fastapi import Request

from prediction_model.services.prediction import PredictionService


def get_prediction_service(request: Request) -> PredictionService:
    return request.app.state.prediction_service
