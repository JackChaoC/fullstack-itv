from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    app_name: str = "Housing Price Prediction Model API"
    version: str = "0.1.0"
    api_prefix: str = ""


settings = Settings()
