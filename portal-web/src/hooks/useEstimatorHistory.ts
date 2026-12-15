"use client";

import { useCallback, useState } from "react";
import type { EstimationRecord } from "@/types/portal";

function normalizeClientRecord(raw: Record<string, unknown>): EstimationRecord {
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

export function useEstimatorHistory(initialHistory: EstimationRecord[] = []) {
  const [history, setHistory] = useState<EstimationRecord[]>(initialHistory);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/estimator/history", { cache: "no-store" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Failed to load history (${res.status})`);
      }
      const data = await res.json();
      const rawList = Array.isArray(data) ? data : data?.items ?? data?.history ?? [];
      const normalized = (rawList as Record<string, unknown>[]).map(normalizeClientRecord);
      setHistory(normalized);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load estimation history");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const addRecord = useCallback((record: EstimationRecord) => {
    setHistory((prev) => {
      const filtered = prev.filter((item) => item.id !== record.id);
      return [record, ...filtered];
    });
  }, []);

  const deleteRecord = useCallback(async (id: string) => {
    setError(null);
    try {
      const res = await fetch(`/api/estimator/history/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok && res.status !== 404) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Delete failed (${res.status})`);
      }
      setHistory((prev) => prev.filter((item) => item.id !== id));
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete estimate");
      return false;
    }
  }, []);

  return {
    history,
    isLoading,
    error,
    refresh,
    addRecord,
    deleteRecord,
  };
}
