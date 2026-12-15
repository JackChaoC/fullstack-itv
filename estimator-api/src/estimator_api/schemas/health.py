from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    ml_model_reachable: bool
    ml_model_url: str
