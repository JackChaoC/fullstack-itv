# Property Value Estimator API (`estimator-api`)

FastAPI backend service (App 1) that provides property valuation estimates, side-by-side property comparisons, model metadata proxying, and SQLite-persisted estimation history backed by `prediction-model`.

## 1. Environment Setup

```bash
cd estimator-api
cp example.env .env
```

Default `.env` values:

```env
PORT=3002
HOST=0.0.0.0
ML_MODEL_URL=http://localhost:3003
```

Optional environment variables:
- `CORS_ORIGINS` (default: `*`, comma-separated list of allowed origins)
- `DB_PATH` (default: `data/estimator_history.db`)
- `ML_TIMEOUT_SECONDS` (default: `10.0`)

## 2. Install & Run Locally

```bash
cd estimator-api
uv sync
uv run estimator-api
```

Or with hot reload for development:

```bash
uv run fastapi dev src/estimator_api/main.py --port 3002
```

Swagger UI: `http://localhost:3002/docs`

## 3. Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/health` | Service health and `prediction-model` reachability |
| `GET` | `/api/estimator/model-info` | Proxies model metadata from `prediction-model` |
| `POST` | `/api/estimator/estimate` | Validates features, predicts price, saves to SQLite history |
| `POST` | `/api/estimator/compare` | Compares 2–5 properties via `prediction-model` batch `/predict` |
| `GET` | `/api/estimator/history` | Lists saved estimation history (newest first) |
| `DELETE` | `/api/estimator/history` | Clears all estimation history |
| `DELETE` | `/api/estimator/history/{item_id}` | Deletes a single estimation history entry |

## 4. Tests

```bash
cd estimator-api
uv run pytest
```

## 5. Docker

```bash
cd estimator-api
docker build -t estimator-api:latest .
docker run --rm -p 3002:3002 -e ML_MODEL_URL=http://prediction-model:3003 estimator-api:latest
```
