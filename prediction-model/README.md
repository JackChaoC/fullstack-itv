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

## 3. 测试数据集与 CLI 批量测试脚本

测试数据直接放在 `src/prediction_model/statics/dataset.xlsx` 的第二个 Sheet（`Test Data For Prediction`，无需 `id` 和 `price` 列）。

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

- **生产模式**（从 `.env` 读取 `HOST`/`PORT` 启动，关闭重载，允许外部访问）：

```bash
uv run prediction-model
```

### 接口与文档

启动后可在浏览器访问 Swagger UI（不要直接访问 `0.0.0.0`）：
- **Docker / 生产默认端口**：`http://localhost:3003/docs`（或 `http://127.0.0.1:3003/docs`）
- **本地 `fastapi dev`**：`http://127.0.0.1:8000/docs`

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/health` | 健康检查 |
| `GET` | `/model-info` | 返回模型系数、截距及测试集评估指标（$R^2$、MAE、RMSE） |
| `POST` | `/predict` | 房价预测，支持单条 JSON 对象或批量 JSON 数组 |

## 5. 单独使用 Docker 镜像

```bash
cd prediction-model
docker build -t prediction-model:latest .
docker run --rm -p 3003:3003 prediction-model:latest
```

> 备注：
> - 若构建过程中 `uv` 下载依赖卡住或超时，可开启 VPN 的 **TUN 模式**后重试。


## 6. 评估指标说明（$R^2$、MAE & RMSE）

设 $y_i$ 为真实房价、$\hat{y}_i$ 为预测房价、$\bar{y}$ 为真实房价均值、$n$ 为测试集样本数：

- **$R^2$（决定系数，越接近 1 越好）**：
  $$R^2 = 1 - \frac{\sum_{i=1}^{n} \left( y_i - \hat{y}_i \right)^2}{\sum_{i=1}^{n} \left( y_i - \bar{y} \right)^2}$$

- **MAE（平均绝对误差，越小越好）**：
  $$\text{MAE} = \frac{1}{n} \sum_{i=1}^{n} \left| y_i - \hat{y}_i \right|$$

- **RMSE（均方根误差，越小越好，对大误差更敏感）**：
  $$\text{RMSE} = \sqrt{\frac{1}{n} \sum_{i=1}^{n} \left( y_i - \hat{y}_i \right)^2}$$

## 7. 模型选型与多重共线性说明（SGDRegressor vs Ridge）

在当前 50 条房价数据集中，各特征之间存在极强的**多重共线性（Multicollinearity）**（例如 `year_built` 与 `square_footage`、`lot_size` 的相关系数高达 $0.988$，且各特征与 `price` 单独看均为强正相关，$r = 0.93 \sim 0.99$）。

- **现象（`SGDRegressor` / 普通线性回归）**：当高度相关的特征同时参与无正则化（或迭代未完全收敛）的线性回归时，模型会将权重集中分配给某几个特征（如 `lot_size`），而把另一些特征（如 `year_built`）压成**负数**（如 `-8,024.10`）来做对冲微调，导致“建造年份越新反而扣钱”的反直觉系数。
- **解决思路（岭回归 `Ridge` / L2 正则化）**：在统计学与机器学习中，解决多重共线性导致系数符号反常的标准做法是引入 L2 正则化（岭回归 `Ridge`），它会将高度相关的特征权重均匀、合理地分摊开。
- **实测对比（`Ridge(alpha=10.0)`）**：在当前数据集上使用 `StandardScaler + Ridge(alpha=10.0)` 后，全部 7 个特征的标准化系数均变为正数，符号符合直觉：
  - `square_footage`: `+9,822.92`
  - `bedrooms`: `+8,271.59`
  - `bathrooms`: `+11,526.05`
  - `year_built`: `+6,765.82`
  - `lot_size`: `+13,056.60`
  - `distance_to_city_center`: `+15,811.30`
  - `school_rating`: `+12,407.97`


