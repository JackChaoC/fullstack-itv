from pydantic import BaseModel


class ModelMetrics(BaseModel):
    r2_score: float
    mae: float
    rmse: float
    train_samples: int
    test_samples: int


class ModelInfoResponse(BaseModel):
    model_type: str
    features: list[str]
    coefficients: dict[str, float]
    intercept: float
    metrics: ModelMetrics
