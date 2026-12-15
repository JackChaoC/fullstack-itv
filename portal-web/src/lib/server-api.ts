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
    estimator: process.env.ESTIMATOR_API_URL || "http://localhost:8001",
    market: process.env.MARKET_API_URL || "http://localhost:8080",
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
    const res = await fetch(`${estimator.replace(/\/+$/, "")}/history`, {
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
      const res = await fetch(`${base}${path}`, {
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

  const properties: MarketProperty[] = Array.isArray(propsRaw)
    ? propsRaw
    : propsRaw?.properties ?? propsRaw?.items ?? propsRaw?.data ?? [];

  return {
    summary: summaryRaw as MarketSummary | null,
    properties,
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
