# Housing Price Prediction Model API

基于 FastAPI 与 Scikit-learn（`StandardScaler + SGDRegressor`）构建的房价预测微服务，提供单条/批量预测、模型系数与指标查询以及健康检查接口。

## 1. 准备工作：配置环境变量

在 `prediction-model/` 目录下复制示例环境变量文件：

```bash
cp example.env .env
```

`example.env` 默认内容：

```env
PORT=8000
```

## 2. 准备训练数据集 (`dataset.xlsx`)

将训练数据放置在 `src/prediction_model/statics/dataset.xlsx`（Sheet 名称为 `House Price Dataset`）。

> 服务启动时会自动检查持久化模型 `src/prediction_model/statics/housing_model.joblib`：
> - 若模型文件**存在**，直接加载复用；
> - 若模型文件**不存在**，则读取 `dataset.xlsx` 进行训练并持久化保存；
> - 若模型和 `dataset.xlsx` **均不存在**，服务会明确报错提示缺少数据集。

数据格式示例（至少包含以下列，展示 1 行示例）：

| id | square_footage | bedrooms | bathrooms | year_built | lot_size | distance_to_city_center | school_rating | price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 1250 | 2 | 1 | 1985 | 5200 | 3.2 | 7.1 | 185000 |

## 3. 准备测试数据集 (`test.xlsx`) 与 CLI 批量测试脚本

将待预测的测试数据放置在 `src/prediction_model/statics/test.xlsx`（默认读取第一个 Sheet，无需 `id` 和 `price` 列）。

数据格式示例（展示 1 行示例）：

| square_footage | bedrooms | bathrooms | year_built | lot_size | distance_to_city_center | school_rating |
| --- | --- | --- | --- | --- | --- | --- |
| 1550 | 3 | 2 | 1997 | 6800 | 4.1 | 7.6 |

项目已在 `src/prediction_model/cmd/cli.py` 中提供测试脚本，并在 `pyproject.toml` 注册了 CLI 命令 `predict-test`，可直接执行批量预测：

```bash
uv run predict-test
```

## 4. 单独启动服务

### 安装依赖

```bash
cd prediction-model
uv sync
```

### 启动服务

- **开发模式**（热重载，仅本地访问）：

```bash
uv run fastapi dev src/prediction_model/main.py
```

- **生产模式**（从 `.env` 读取 `PORT` 启动，关闭重载，允许外部访问）：

```bash
uv run serve
```

> 服务默认监听 `0.0.0.0`，端口由 `.env` 中的 `PORT`（默认 `8000`）决定；也可通过环境变量 `HOST` 覆盖监听地址。

### 接口与文档

启动后可访问 Swagger UI：`http://127.0.0.1:8000/docs`

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/health` | 健康检查 |
| `GET` | `/model-info` | 返回模型系数、截距及测试集评估指标（$R^2$、MAE、RMSE） |
| `POST` | `/predict` | 房价预测，支持单条 JSON 对象或批量 JSON 数组 |
