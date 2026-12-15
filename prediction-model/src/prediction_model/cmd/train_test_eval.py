from pathlib import Path

import pandas as pd
from sklearn.linear_model import SGDRegressor
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler


def main() -> None:
    path = Path(__file__).resolve().parent.parent / "statics" / "dataset.xlsx"
    df = pd.read_excel(io=path, sheet_name="House Price Dataset")
    # id is not needed when training
    df = df.drop("id", axis=1)

    # Split data as features and target
    x = df.iloc[:, 0:7]
    y = df.iloc[:, 7]

    # Transform to train dataset and test dataset
    x_train, x_test, y_train, y_test = train_test_split(
        x, y, test_size=0.1, random_state=42
    )

    model = make_pipeline(
        StandardScaler(),
        SGDRegressor(max_iter=1000, tol=1e-3, random_state=42),
    )
    model.fit(x_train, y_train)

    prediction = model.predict(x_test)
    prediction_rounded = pd.Series(prediction, index=x_test.index).round(1)

    test_output = x_test.assign(price=y_test, predicted_price=prediction_rounded)
    test_output = test_output.reset_index(names="sequence")
    print(test_output.to_string(index=False))


if __name__ == "__main__":
    main()
