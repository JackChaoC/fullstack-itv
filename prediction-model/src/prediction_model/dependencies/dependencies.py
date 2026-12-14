from typing import Annotated

from fastapi import Depends, Request

from prediction_model.services.prediction import ModelArtifact, PredictionService


def get_model_artifact(request: Request) -> ModelArtifact:
    artifact: ModelArtifact | None = getattr(request.app.state, "model_artifact", None)
    if artifact is None:
        raise RuntimeError("ML model is not initialized")
    return artifact


ModelArtifactDep = Annotated[ModelArtifact, Depends(get_model_artifact)]


def get_prediction_service(
    artifact: Annotated[ModelArtifact, Depends(get_model_artifact)],
) -> PredictionService:
    return PredictionService(artifact=artifact)


PredictionServiceDep = Annotated[PredictionService, Depends(get_prediction_service)]
