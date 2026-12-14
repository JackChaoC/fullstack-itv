from pathlib import Path

import pandas as pd
from sklearn.linear_model import SGDRegressor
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


class PredictionService:
    def __init__(self, dataset_path: Path | None = None) -> None:
        self.dataset_path = dataset_path or (
            Path(__file__).resolve().parent.parent / "statics" / "dataset.xlsx"
        )
        self.model: Pipeline | None = None

    def train(self) -> None:
        df = pd.read_excel(io=self.dataset_path, sheet_name="House Price Dataset")
        # id is not needed when training
        if "id" in df.columns:
            df = df.drop("id", axis=1)

        # Split data as train_data and train_target
        x = df[FEATURE_COLUMNS]
        y = df["price"]

        # Transform to train dataset and test dataset
        x_train, _x_test, y_train, _y_test = train_test_split(
            x, y, test_size=0.1, random_state=42
        )

        model = make_pipeline(
            StandardScaler(),
            SGDRegressor(max_iter=1000, tol=1e-3, random_state=42),
        )
        model.fit(x_train, y_train)
        self.model = model

    def predict(self, items: list[HouseFeatures]) -> list[float]:
        if self.model is None:
            raise RuntimeError("Model is not initialized")

        df = pd.DataFrame([item.model_dump() for item in items], columns=FEATURE_COLUMNS)
        predictions = self.model.predict(df)
        return [round(float(val), 1) for val in predictions]
