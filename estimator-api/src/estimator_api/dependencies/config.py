import os
from dataclasses import dataclass

from dotenv import load_dotenv

load_dotenv()


def _parse_cors_origins(raw: str) -> tuple[str, ...]:
    origins = [origin.strip() for origin in raw.split(",") if origin.strip()]
    return tuple(origins) if origins else ("*",)


@dataclass(frozen=True)
class Settings:
    app_name: str = "Property Value Estimator API"
    version: str = "0.1.0"
    api_prefix: str = ""
    host: str = os.getenv("HOST", "0.0.0.0")
    port: int = int(os.getenv("PORT", "3002"))
    ml_model_url: str = os.getenv("ML_MODEL_URL", "http://localhost:3003").rstrip("/")
    ml_timeout_seconds: float = float(os.getenv("ML_TIMEOUT_SECONDS", "10.0"))
    cors_origins: tuple[str, ...] = _parse_cors_origins(os.getenv("CORS_ORIGINS", "*"))
    db_path: str = os.getenv("DB_PATH", "data/estimator_history.db")


settings = Settings()
