import sys
from pathlib import Path

import pandas as pd

from prediction_model.schemas.predict import HouseFeatures
from prediction_model.services.prediction import (
    DEFAULT_DATASET_PATH,
    FEATURE_COLUMNS,
    PredictionService,
    load_or_train_model,
)

DEFAULT_TEST_SHEET = 1


def run_test_predictions(
    test_path: Path | None = None,
    sheet_name: str | int = DEFAULT_TEST_SHEET,
) -> None:
    target_test = test_path or DEFAULT_DATASET_PATH
    if not target_test.exists():
        print(
            f"Error: Dataset file not found at '{target_test}'. "
            "Please prepare src/prediction_model/statics/dataset.xlsx first.",
            file=sys.stderr,
        )
        sys.exit(1)

    try:
        artifact = load_or_train_model()
    except FileNotFoundError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        sys.exit(1)

    df = pd.read_excel(io=target_test, sheet_name=sheet_name)
    missing_cols = [col for col in FEATURE_COLUMNS if col not in df.columns]
    if missing_cols:
        print(
            f"Error: Missing required columns in '{target_test}': {missing_cols}",
            file=sys.stderr,
        )
        sys.exit(1)

    items = [
        HouseFeatures(**row)
        for row in df[FEATURE_COLUMNS].to_dict(orient="records")
    ]
    service = PredictionService(artifact=artifact)
    predictions = service.predict(items)

    result = df[FEATURE_COLUMNS].copy()
    result["predicted_price"] = predictions
    print(result.to_string(index=False))


if __name__ == "__main__":
    run_test_predictions()
