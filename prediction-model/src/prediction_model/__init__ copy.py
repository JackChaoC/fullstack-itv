import pandas as pd
import numpy as np
from pathlib import Path
from sklearn.linear_model import SGDRegressor
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

path = Path(__file__).parent.joinpath("statics", "dataset.xlsx")
df = pd.read_excel(io=path, sheet_name="House Price Dataset")
# id is no need when training
df = df.drop("id", axis=1)
print(df)

# splite data as train_data and train_target
x = df.iloc[:, 1:7]
y = df.iloc[:, 7]

x_train: pd.DataFrame
x_test: pd.DataFrame
y_train: pd.Series
y_test: pd.Series

# transform to train dataset and test dataset, "test_size: the percentage of test/total"
x_train, x_test, y_train, y_test = train_test_split(
    x, y, test_size=0.1, random_state=42
)

# print(x_test, "\n\r")
# print(y_test)


# "max_iter: loop time", "tol: percision", "random_state: a value which define the shuffle sequence"
model = make_pipeline(
    StandardScaler(), SGDRegressor(max_iter=1000, tol=1e-3, random_state=42)
)

model.fit(x_train, y_train)
prediction = model.predict(x_test)
prediction_int = pd.to_numeric(pd.Series(prediction)).round(1)

test_ouput = x_test.assign(price=y_test)
test_ouput = test_ouput.reset_index(names="sequence").assign(
    predicted_price=prediction_int
)
print(test_ouput)


def main() -> None:
    print("1234")


if __name__ == "main":
    main()
