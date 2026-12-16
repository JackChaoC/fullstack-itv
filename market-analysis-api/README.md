# Market Analysis API

Java 21 + Spring Boot 3.4.4 backend for housing market analysis, dataset filtering/export, Caffeine caching, and "What-If" price simulation via the `prediction-model` ML service.

## Stack

- **Java**: 21 (Temurin)
- **Framework**: Spring Boot 3.4.4 (`web`, `validation`, `jdbc`, `cache`, `actuator`)
- **Database**: MySQL (`market_db.properties` via `mysql-connector-j`)
- **Cache**: Caffeine (`properties`, `marketSummary` caches with `recordStats`)
- **HTTP Client**: Spring `RestClient`
- **Build**: Maven (`pom.xml`) + Multi-stage Docker build

## Database & Dataset Initialization

- **Schema (DDL)**: Managed externally by `docker/mysql/init.sql` (`market_db.properties`), not by application code.
- **Seed Timing (`housing_dataset.csv`)**: Triggered once on Spring Boot startup via `DatasetLoaderService#initDatabase()` (`@PostConstruct`):
  1. Queries `SELECT COUNT(*) FROM properties`.
  2. If the table is empty (`0` rows), reads `classpath:data/housing_dataset.csv` and batch-inserts the 50 housing records into `market_db.properties`.
  3. If the table already contains rows (`> 0`), skips seeding (`skipping seed`) so existing data is never duplicated or overwritten across restarts.

## Configuration

Copy `example.env` to `.env` if needed:

```bash
PORT=3001
ML_MODEL_URL=http://localhost:3003
CORS_ALLOWED_ORIGINS=*
SPRING_DATASOURCE_URL=jdbc:mysql://localhost:3306/market_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
SPRING_DATASOURCE_USERNAME=estimator
SPRING_DATASOURCE_PASSWORD=estimator_pass
```

Inside Docker Compose, `ML_MODEL_URL` defaults to `http://prediction-model:3003` and `SPRING_DATASOURCE_URL` points to `mysql:3306/market_db`.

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
docker run -p 3001:3001 -e ML_MODEL_URL=http://host.docker.internal:3003 market-analysis-api
```
