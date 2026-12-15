"use client";

import { useCallback, useEffect, useState } from "react";
import type { PortalHealthResponse } from "@/types/portal";

export function useApiStatus(pollIntervalMs = 30000) {
  const [health, setHealth] = useState<PortalHealthResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`Health check failed (${res.status})`);
      }
      const data = (await res.json()) as PortalHealthResponse;
      setHealth(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to check status");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    if (pollIntervalMs <= 0) return;
    const id = setInterval(() => {
      void refresh();
    }, pollIntervalMs);
    return () => clearInterval(id);
  }, [refresh, pollIntervalMs]);

  return {
    health,
    overallStatus: health?.status ?? "offline",
    isLoading,
    error,
    refresh,
  };
}
