import type {
  EstimationRecord,
  MarketProperty,
  MarketSummary,
  ModelInfoResponse,
  PortalHealthResponse,
  ServiceStatusItem,
} from "@/types/portal";

export function getBackendUrls() {
  return {
    estimator: process.env.ESTIMATOR_API_URL || "http://localhost:3002",
    market: process.env.MARKET_API_URL || "http://localhost:3001",
    mlModel: process.env.ML_MODEL_URL || "http://localhost:3003",
  };
}

async function probeService(
  key: "estimator" | "market" | "ml_model",
  name: string,
  baseUrl: string
): Promise<ServiceStatusItem> {
  const start = Date.now();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/health`, {
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timer);
    const latencyMs = Date.now() - start;

    if (!res.ok) {
      return {
        key,
        name,
        url: baseUrl,
        status: "degraded",
        latencyMs,
        detail: `HTTP ${res.status}`,
      };
    }
    return {
      key,
      name,
      url: baseUrl,
      status: "healthy",
      latencyMs,
      detail: "Connected",
    };
  } catch (err) {
    return {
      key,
      name,
      url: baseUrl,
      status: "offline",
      latencyMs: null,
      detail: err instanceof Error ? err.message : "Unreachable",
    };
  }
}

export async function getPortalHealthServer(): Promise<PortalHealthResponse> {
  const urls = getBackendUrls();
  const [estimator, market, ml_model] = await Promise.all([
    probeService("estimator", "Property Value Estimator API", urls.estimator),
    probeService("market", "Market Analysis API", urls.market),
    probeService("ml_model", "ML Prediction Service", urls.mlModel),
  ]);

  const statuses = [estimator.status, market.status, ml_model.status];
  let overall: "healthy" | "degraded" | "offline" = "offline";
  if (statuses.every((s) => s === "healthy")) {
    overall = "healthy";
  } else if (statuses.some((s) => s === "healthy" || s === "degraded")) {
    overall = "degraded";
  }

  return {
    status: overall,
    services: { estimator, market, ml_model },
    checkedAt: new Date().toISOString(),
  };
}

export async function getModelInfoServer(): Promise<ModelInfoResponse | null> {
  const { mlModel, estimator } = getBackendUrls();
  for (const base of [mlModel, estimator]) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2500);
      const res = await fetch(`${base.replace(/\/+$/, "")}/model-info`, {
        cache: "no-store",
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        return (await res.json()) as ModelInfoResponse;
      }
    } catch {
      // try next
    }
  }
  return null;
}

export async function getInitialHistoryServer(): Promise<EstimationRecord[]> {
  const { estimator } = getBackendUrls();
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`${estimator.replace(/\/+$/, "")}/api/estimator/history`, {
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = await res.json();
    const list = Array.isArray(data) ? data : data?.items ?? data?.history ?? [];
    return normalizeHistoryList(list);
  } catch {
    return [];
  }
}

function normalizeMarketProperty(raw: Record<string, unknown>): MarketProperty {
  const sqft = Number(raw.square_footage ?? raw.squareFootage ?? 0);
  const price = Number(raw.price ?? 0);
  const pps =
    raw.price_per_sqft !== undefined
      ? Number(raw.price_per_sqft)
      : raw.pricePerSqft !== undefined
      ? Number(raw.pricePerSqft)
      : sqft > 0
      ? price / sqft
      : 0;
  const id = raw.id as string | number;

  return {
    id,
    property_name:
      (raw.property_name as string | undefined) ??
      (raw.propertyName as string | undefined) ??
      `Property #${id}`,
    square_footage: sqft,
    bedrooms: Number(raw.bedrooms ?? 0),
    bathrooms: Number(raw.bathrooms ?? 0),
    year_built: Number(raw.year_built ?? raw.yearBuilt ?? 0),
    lot_size: Number(raw.lot_size ?? raw.lotSize ?? 0),
    distance_to_city_center: Number(
      raw.distance_to_city_center ?? raw.distanceToCityCenter ?? 0
    ),
    school_rating: Number(raw.school_rating ?? raw.schoolRating ?? 0),
    price,
    price_per_sqft: Number(pps.toFixed(2)),
  };
}

export function normalizeMarketProperties(raw: unknown): MarketProperty[] {
  const list = Array.isArray(raw)
    ? raw
    : (raw as Record<string, unknown> | null)?.properties ??
      (raw as Record<string, unknown> | null)?.items ??
      (raw as Record<string, unknown> | null)?.data ??
      [];
  if (!Array.isArray(list)) return [];
  return list
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map(normalizeMarketProperty);
}

export function normalizeMarketSummary(raw: unknown): MarketSummary | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const bedroomDist = r.bedroomDistribution as Record<string, number> | undefined;
  const byBedrooms = Array.isArray(r.by_bedrooms)
    ? (r.by_bedrooms as MarketSummary["by_bedrooms"])
    : bedroomDist
    ? Object.entries(bedroomDist).map(([beds, count]) => ({
        bedrooms: Number(beds),
        count: Number(count),
        avg_price: 0,
        avg_sqft: 0,
        avg_price_per_sqft: 0,
      }))
    : undefined;

  return {
    total_properties: Number(r.total_properties ?? r.totalCount ?? 0),
    avg_price: Number(r.avg_price ?? r.avgPrice ?? 0),
    median_price: Number(r.median_price ?? r.medianPrice ?? 0),
    min_price: Number(r.min_price ?? r.minPrice ?? 0),
    max_price: Number(r.max_price ?? r.maxPrice ?? 0),
    avg_sqft: Number(r.avg_sqft ?? r.avgSquareFootage ?? 0),
    avg_price_per_sqft: Number(r.avg_price_per_sqft ?? r.avgPricePerSqft ?? 0),
    avg_school_rating: Number(r.avg_school_rating ?? r.avgSchoolRating ?? 0),
    by_bedrooms: byBedrooms,
    by_school_rating: r.by_school_rating as MarketSummary["by_school_rating"],
    by_decade: r.by_decade as MarketSummary["by_decade"],
  };
}

export async function getInitialMarketDataServer(): Promise<{
  summary: MarketSummary | null;
  properties: MarketProperty[];
}> {
  const { market } = getBackendUrls();
  const base = market.replace(/\/+$/, "");

  const fetchJson = async (path: string) => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2500);
      const res = await fetch(`${base}/api/market${path}`, {
        cache: "no-store",
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  };

  const [summaryRaw, propsRaw] = await Promise.all([
    fetchJson("/summary"),
    fetchJson("/properties"),
  ]);

  return {
    summary: normalizeMarketSummary(summaryRaw),
    properties: normalizeMarketProperties(propsRaw),
  };
}

export function normalizeEstimationRecord(raw: Record<string, unknown>): EstimationRecord {
  const features = (raw.features as Record<string, unknown> | undefined) ?? raw;
  const sqft = Number(features.square_footage ?? raw.square_footage ?? 0);
  const price = Number(raw.predicted_price ?? raw.estimated_price ?? 0);
  const pps =
    raw.price_per_sqft !== undefined
      ? Number(raw.price_per_sqft)
      : sqft > 0
      ? price / sqft
      : 0;

  return {
    id: String(raw.id ?? crypto.randomUUID()),
    property_name: String(
      raw.property_name ?? features.property_name ?? `Property #${raw.id ?? "New"}`
    ),
    predicted_price: price,
    price_per_sqft: pps,
    square_footage: sqft,
    bedrooms: Number(features.bedrooms ?? raw.bedrooms ?? 0),
    bathrooms: Number(features.bathrooms ?? raw.bathrooms ?? 0),
    year_built: Number(features.year_built ?? raw.year_built ?? 2000),
    lot_size: Number(features.lot_size ?? raw.lot_size ?? 0),
    distance_to_city_center: Number(
      features.distance_to_city_center ?? raw.distance_to_city_center ?? 0
    ),
    school_rating: Number(features.school_rating ?? raw.school_rating ?? 0),
    created_at: String(raw.created_at ?? raw.timestamp ?? new Date().toISOString()),
    feature_contributions:
      (raw.feature_contributions as Record<string, number> | undefined) ?? undefined,
  };
}

export function normalizeHistoryList(items: unknown[]): EstimationRecord[] {
  if (!Array.isArray(items)) return [];
  return items
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map(normalizeEstimationRecord);
}
