# Fullstack Interview Portal

基于统一 Next.js 门户与多语言微服务（Python FastAPI + Java 21 Spring Boot + Scikit-learn ML API）构建的全栈房产估值与市场分析平台。

## 架构概览

```text
Browser (http://localhost:8000)
   │
   ▼
portal-web (Next.js App Router, :8000)
   ├── /api/estimator/* ──▶ estimator-api (Python FastAPI, :3002) ──▶ prediction-model (:3003)
   └── /api/market/*    ──▶ market-analysis-api (Java 21 Spring Boot, :3001) ──▶ prediction-model (:3003)
```

---

## 一键启动全部服务（Docker Compose）

在仓库根目录执行一条命令即可构建并启动全部 5 个服务（`mysql`、`prediction-model`、`estimator-api`、`market-analysis-api`、`portal-web`）：

```bash
docker compose up --build
```

后台静默启动：

```bash
docker compose up --build -d
```

停止并清理容器（保留 MySQL 数据卷）：

```bash
docker compose down
```

彻底清理容器、数据卷（`-v`）及本地构建镜像：

```bash
# 仅删除本地 build 的镜像（保留 mysql:8.0.45 等基础镜像）
docker compose down -v --rmi local

# 删除全部服务关联镜像（含 mysql:8.0.45）
docker compose down -v --rmi all

# 可选：清理悬空镜像与构建缓存
docker image prune -f && docker builder prune -f
```

### 数据库初始化说明（`docker/mysql/init.sql`）

`docker-compose.yml` 将 `./docker/mysql/init.sql` 挂载到 MySQL 容器的 `/docker-entrypoint-initdb.d/init.sql:ro`，统一负责创建 `estimator_db`、`market_db` 两个数据库以及 `estimation_history`、`properties` 两张表（应用代码中不包含建表/migration 逻辑）。

- **何时触发**：**仅在 MySQL 数据卷（`mysql_data`，即 `/var/lib/mysql`）为空、首次初始化时触发一次**。
- **何时不会触发**：只要 `mysql_data` 卷已有数据，后续普通的 `docker compose restart`、`down` 后再 `up`、或重建 `portal-mysql` 容器都**不会**再次执行 `init.sql`。
- **修改 `init.sql` 后如何重新生效**：
  - 全新初始化（**会清空旧数据**）：
    ```bash
    docker compose down -v && docker compose up -d
    ```
  - 保留现有数据（手动补执行）：
    ```bash
    docker exec -i portal-mysql mysql -uroot -proot_pass < docker/mysql/init.sql
    ```

---

## 各项目与接口（Endpoints）说明

### 1. `portal-web` — 统一 Next.js 门户平台（前端）
- **技术栈**：Next.js (App Router)、TypeScript、Tailwind CSS
- **访问地址**：`http://localhost:8000`
- **页面路由**：
  - `/`：门户总览（系统架构、服务健康状态、ML 模型指标）
  - `/estimator`：App 1 — 房产估值计算器（表单校验、表格+图表结果、估值历史、多房源并排对比）
  - `/market-analysis`：App 2 — 房产市场分析平台（交互式仪表盘、细分市场筛选、What-if 敏感度分析、CSV/PDF 导出、排序分页表格）
- **内部代理端点**：
  - `GET /api/health`
  - `ALL /api/estimator/*` → 转发至 `estimator-api`
  - `ALL /api/market/*` → 转发至 `market-analysis-api`

### 2. `prediction-model` — 房价预测模型服务（Task 1，Python）
- **技术栈**：Python 3.14、FastAPI、Scikit-learn (`StandardScaler + SGDRegressor`)
- **访问地址**：`http://localhost:3003`
- **Swagger UI**：`http://localhost:3003/docs`
- **核心 Endpoints**：
  - `GET /health` — 服务健康检查
  - `GET /model-info` — 模型系数、截距与测试集评估指标（$R^2$、MAE、RMSE）
  - `POST /predict` — 房价预测（支持单条对象或批量数组）

### 3. `estimator-api` — 房产估值计算器后端（Task 2 App 1，Python）
- **技术栈**：Python 3.14、FastAPI、httpx、PyMySQL（持久化至 MySQL `estimator_db.estimation_history`）
- **访问地址**：`http://localhost:3002`
- **Swagger UI**：`http://localhost:3002/docs`
- **核心 Endpoints**：
  - `GET /health` — 服务及底层 ML 模型连通性检查
  - `GET /api/estimator/model-info` — 获取 ML 模型信息
  - `POST /api/estimator/estimate` — 校验房产特征、调用 ML 模型预测并保存历史记录
  - `POST /api/estimator/compare` — 多套房产（2~5 套）批量估值与并排对比
  - `GET /api/estimator/history` — 查询历史估值记录
  - `DELETE /api/estimator/history` / `DELETE /api/estimator/history/{item_id}` — 清空或删除单条记录

### 4. `market-analysis-api` — 房产市场分析后端（Task 2 App 2，Java）
- **技术栈**：Java 21、Spring Boot 3.4.4、Spring JDBC / MySQL（持久化至 `market_db.properties`）、Spring Cache
- **访问地址**：`http://localhost:3001`
- **核心 Endpoints**：
  - `GET /health` — 服务健康检查
  - `GET /api/market/properties` — 按价格、卧室数、面积、学区评分筛选与排序房产数据（支持缓存）
  - `GET /api/market/summary` — 市场聚合统计指标（均价、中位数、分布与细分统计，支持缓存）
  - `POST /api/market/what-if` — 调用 ML 模型计算多组假设场景下的房价变化
  - `GET /api/market/export/csv` — 导出筛选后的 CSV 报表
