# PropVal Portal (`portal-web`)

Unified Next.js App Router frontend & Backend-for-Frontend (BFF) proxy for the Real Estate Valuation & Market Intelligence Platform.

## Features

- **Unified Navigation & Layout**: Shared top navigation switching between Portal Home (`/`), Property Value Estimator (`/estimator`), and Property Market Analysis (`/market-analysis`), with a live backend service status indicator.
- **Next.js API Proxy Routes**:
  - `/api/health` — Aggregates health & latency from `estimator-api`, `market-analysis-api`, and `prediction-model`.
  - `/api/estimator/[...path]` — Proxies browser requests to `ESTIMATOR_API_URL`.
  - `/api/market/[...path]` — Proxies browser requests to `MARKET_API_URL` (including CSV export downloads).
- **App 1 — Property Value Estimator (`/estimator`)**:
  - Validated 7-field property form (`square_footage`, `bedrooms`, `bathrooms`, `year_built`, `lot_size`, `distance_to_city_center`, `school_rating`, plus optional `property_name`).
  - Tabular feature breakdown + responsive SVG feature impact chart.
  - Persistent estimation history (load, refresh, delete).
  - Side-by-side multi-property comparison table & grouped bar chart (`POST /api/estimator/compare`).
- **App 2 — Property Market Analysis (`/market-analysis`)**:
  - Interactive SVG visualizations (average price by bedrooms, price vs. sqft scatter plot, school rating segments).
  - Debounced segment filters (bedrooms, price range, sqft range, school rating, search).
  - Real-time ML "What-If" sensitivity tool (`POST /api/market/what-if`).
  - Sortable, paginated data table.
  - CSV export (`/api/market/export/csv`) and client-side PDF report export (`jspdf`).
- **Accessibility & Resilience**: Semantic HTML, skip-to-content link, `aria-current`, `aria-sort`, `aria-live` status regions, layout & route-level `loading.tsx` and `error.tsx` boundaries.

## Environment Variables

Copy `example.env` to `.env` and adjust as needed:

```env
ESTIMATOR_API_URL=http://localhost:3002
MARKET_API_URL=http://localhost:3001
ML_MODEL_URL=http://localhost:3003
NEXT_PUBLIC_APP_NAME=PropVal Real Estate Portal
```

In Docker Compose, set `ESTIMATOR_API_URL=http://estimator-api:3002`, `MARKET_API_URL=http://market-analysis-api:3001`, and `ML_MODEL_URL=http://prediction-model:3003`. Browser clients always call same-origin `/api/estimator/*` and `/api/market/*`.

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:8000](http://localhost:8000).

## Production Build & Verification

```bash
npx tsc --noEmit
npm run build
npm run start
```

## Docker

Multi-stage `node:24-alpine` build using Next.js `output: "standalone"`:

```bash
docker build -t propval-portal-web .
docker run -p 8000:8000 \
  -e ESTIMATOR_API_URL=http://host.docker.internal:3002 \
  -e MARKET_API_URL=http://host.docker.internal:3001 \
  -e ML_MODEL_URL=http://host.docker.internal:3003 \
  propval-portal-web
```
