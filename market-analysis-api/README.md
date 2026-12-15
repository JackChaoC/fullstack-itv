# Market Analysis API

Java 21 + Spring Boot 3.4.4 backend for housing market analysis, dataset filtering/export, Caffeine caching, and "What-If" price simulation via the `prediction-model` ML service.

## Stack

- **Java**: 21 (Temurin)
- **Framework**: Spring Boot 3.4.4 (`web`, `validation`, `cache`, `actuator`)
- **Cache**: Caffeine (`properties`, `marketSummary` caches with `recordStats`)
- **HTTP Client**: Spring `RestClient`
- **Build**: Maven (`pom.xml`) + Multi-stage Docker build

## Configuration

Copy `example.env` to `.env` if needed:

```bash
PORT=8080
ML_MODEL_URL=http://localhost:3003
CORS_ALLOWED_ORIGINS=*
```

Inside Docker Compose, `ML_MODEL_URL` defaults to `http://prediction-model:3003`.

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/health` | Service health status and loaded dataset record count |
| `GET` | `/api/market/properties` | Filterable & sortable property list (`minPrice`, `maxPrice`, `bedrooms`, `minSqft`, `maxSqft`, `minSchoolRating`, `minYearBuilt`, `maxYearBuilt`, `sortBy`, `sortDir`) |
| `GET` | `/api/market/summary` | Aggregate stats (`totalCount`, `avgPrice`, `medianPrice`, `minPrice`, `maxPrice`, `avgPricePerSqft`, `bedroomDistribution`, `priceByYearDecade`, `schoolRatingSegments`), supports same filter params |
| `POST` | `/api/market/what-if` | Accepts `baseProperty` + `scenarios` overrides; calls `ML_MODEL_URL/predict` in batch and returns predicted prices & deltas |
| `GET` | `/api/market/export/csv` | Exports filtered properties as downloadable `text/csv` |
| `GET` | `/api/market/cache/stats` | Exposes Caffeine cache hit/miss/size statistics |
| `GET` | `/actuator/caches` | Spring Actuator cache inspection |

All `GET /api/market/properties` and `GET /api/market/summary` responses include `X-Cache-Name`, `X-Cache-Hit-Count`, and `X-Cache-Miss-Count` headers.

## Build & Run with Docker

```bash
docker build -t market-analysis-api .
docker run -p 8080:8080 -e ML_MODEL_URL=http://host.docker.internal:3003 market-analysis-api
```
