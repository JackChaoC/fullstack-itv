from dataclasses import dataclass
from pathlib import Path

import joblib
import pandas as pd
from sklearn.linear_model import SGDRegressor
from sklearn.metrics import mean_absolute_error, r2_score, root_mean_squared_error
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline, make_pipeline
from sklearn.preprocessing import StandardScaler

from prediction_model.schemas.predict import HouseFeatures

FEATURE_COLUMNS = [
    "square_footage",
    "bedrooms",
    "bathrooms",
    "year_built",
    "lot_size",
    "distance_to_city_center",
    "school_rating",
]

STATICS_DIR = Path(__file__).resolve().parent.parent / "statics"
DEFAULT_DATASET_PATH = STATICS_DIR / "dataset.xlsx"
DEFAULT_MODEL_PATH = STATICS_DIR / "housing_model.joblib"


@dataclass
class ModelArtifact:
    model: Pipeline
    model_type: str
    feature_names: list[str]
    coefficients: dict[str, float]
    intercept: float
    metrics: dict[str, float | int]


def train_housing_model(
    dataset_path: Path | None = None,
    model_path: Path | None = None,
) -> ModelArtifact:
    target_dataset = dataset_path or DEFAULT_DATASET_PATH
    if not target_dataset.exists():
        raise FileNotFoundError(
            f"Dataset file not found at '{target_dataset}'. "
            "Please place dataset.xlsx in src/prediction_model/statics/ before training."
        )

    df = pd.read_excel(io=target_dataset, sheet_name="House Price Dataset")
    if "id" in df.columns:
        df = df.drop("id", axis=1)

    x = df[FEATURE_COLUMNS]
    y = df["price"]

    x_train, x_test, y_train, y_test = train_test_split(
        x, y, test_size=0.1, random_state=42
    )

    model = make_pipeline(
        StandardScaler(),
        SGDRegressor(max_iter=1000, tol=1e-3, random_state=42),
    )
    model.fit(x_train, y_train)

    y_pred = model.predict(x_test)
    regressor: SGDRegressor = model.named_steps["sgdregressor"]

    artifact = ModelArtifact(
        model=model,
        model_type="SGDRegressor (with StandardScaler)",
        feature_names=list(FEATURE_COLUMNS),
        coefficients={
            name: round(float(coef), 4)
            for name, coef in zip(FEATURE_COLUMNS, regressor.coef_, strict=True)
        },
        intercept=round(float(regressor.intercept_[0]), 4),
        metrics={
            "r2_score": round(float(r2_score(y_test, y_pred)), 4),
            "mae": round(float(mean_absolute_error(y_test, y_pred)), 2),
            "rmse": round(float(root_mean_squared_error(y_test, y_pred)), 2),
            "train_samples": int(len(x_train)),
            "test_samples": int(len(x_test)),
        },
    )

    target_model = model_path or DEFAULT_MODEL_PATH
    target_model.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(artifact, target_model)
    return artifact


def load_or_train_model(
    dataset_path: Path | None = None,
    model_path: Path | None = None,
) -> ModelArtifact:
    target_model = model_path or DEFAULT_MODEL_PATH
    if target_model.exists():
        return joblib.load(target_model)
    return train_housing_model(dataset_path=dataset_path, model_path=target_model)


class PredictionService:
    def __init__(self, artifact: ModelArtifact) -> None:
        self._artifact = artifact

    def predict(self, items: list[HouseFeatures]) -> list[float]:
        df = pd.DataFrame([item.model_dump() for item in items], columns=FEATURE_COLUMNS)
        predictions = self._artifact.model.predict(df)
        return [round(float(val), 1) for val in predictions]

    def get_model_info(self) -> dict:
        return {
            "model_type": self._artifact.model_type,
            "features": self._artifact.feature_names,
            "coefficients": self._artifact.coefficients,
            "intercept": self._artifact.intercept,
            "metrics": self._artifact.metrics,
        }
