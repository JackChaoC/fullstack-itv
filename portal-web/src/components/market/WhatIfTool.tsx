"use client";

import { useEffect, useState } from "react";
import { RotateCcw, Sliders, TrendingDown, TrendingUp } from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";
import { formatCurrency, formatCurrencyExact, formatNumber } from "@/lib/format";
import type { WhatIfResponse } from "@/types/portal";

const BASELINE_FEATURES = {
  square_footage: 1850,
  bedrooms: 3,
  bathrooms: 2.0,
  year_built: 2002,
  lot_size: 7000,
  distance_to_city_center: 5.0,
  school_rating: 7.5,
};

export function WhatIfTool() {
  const [features, setFeatures] = useState(BASELINE_FEATURES);
  const debounced = useDebounce(features, 250);

  const [result, setResult] = useState<WhatIfResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/market/what-if", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            baseProperty: BASELINE_FEATURES,
            scenarios: [
              {
                label: "Adjusted Scenario",
                ...debounced,
              },
            ],
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.message || data.detail || data.error || `HTTP ${res.status}`);
        }
        if (!active) return;

        const firstScenario = Array.isArray(data.scenarios) ? data.scenarios[0] : null;
        const baseline = Number(
          data.basePredictedPrice ?? data.baseline_price ?? data.base_price ?? data.predicted_price ?? 0
        );
        const adjusted = Number(
          firstScenario?.predictedPrice ?? data.adjusted_price ?? data.new_price ?? data.predicted_price ?? baseline
        );
        const diff = Number(
          firstScenario?.priceDelta ?? data.price_difference ?? adjusted - baseline
        );
        const pct =
          firstScenario?.percentageDelta !== undefined
            ? Number(firstScenario.percentageDelta)
            : data.percent_change !== undefined
            ? Number(data.percent_change)
            : baseline > 0
            ? (diff / baseline) * 100
            : 0;

        setResult({
          baseline_price: baseline,
          adjusted_price: adjusted,
          price_difference: diff,
          percent_change: pct,
          price_per_sqft:
            data.price_per_sqft !== undefined
              ? Number(data.price_per_sqft)
              : adjusted / Math.max(1, debounced.square_footage),
        });
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "What-if simulation unavailable"
        );
      } finally {
        if (active) setLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [debounced]);

  const sliders: {
    key: keyof typeof BASELINE_FEATURES;
    label: string;
    min: number;
    max: number;
    step: number;
    unit?: string;
  }[] = [
    {
      key: "square_footage",
      label: "Square Footage",
      min: 600,
      max: 5000,
      step: 50,
      unit: "sqft",
    },
    { key: "bedrooms", label: "Bedrooms", min: 1, max: 7, step: 1, unit: "bd" },
    {
      key: "bathrooms",
      label: "Bathrooms",
      min: 1,
      max: 6,
      step: 0.5,
      unit: "ba",
    },
    { key: "year_built", label: "Year Built", min: 1940, max: 2026, step: 1 },
    {
      key: "lot_size",
      label: "Lot Size",
      min: 2000,
      max: 25000,
      step: 250,
      unit: "sqft",
    },
    {
      key: "distance_to_city_center",
      label: "Distance to City Center",
      min: 0.5,
      max: 25,
      step: 0.5,
      unit: "mi",
    },
    {
      key: "school_rating",
      label: "School Rating",
      min: 1,
      max: 10,
      step: 0.1,
      unit: "/ 10",
    },
  ];

  const isPositive = (result?.price_difference ?? 0) >= 0;

  return (
    <section
      aria-labelledby="what-if-heading"
      className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sliders className="h-5 w-5 text-indigo-600" aria-hidden="true" />
          <div>
            <h2 id="what-if-heading" className="text-lg font-bold text-slate-900">
              &ldquo;What-If&rdquo; ML Price Sensitivity Tool
            </h2>
            <p className="text-xs text-slate-500">
              Adjust property attributes to see real-time ML valuation impact via{" "}
              <code className="font-mono">POST /api/market/what-if</code>.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setFeatures(BASELINE_FEATURES)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Baseline
        </button>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-12">
        {/* Sliders */}
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
          {sliders.map((s) => (
            <div
              key={s.key}
              className="rounded-lg border border-slate-100 bg-slate-50 p-3"
            >
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label
                  htmlFor={`whatif-${s.key}`}
                  className="font-medium text-slate-700"
                >
                  {s.label}
                </label>
                <span className="font-mono font-semibold text-indigo-700">
                  {formatNumber(features[s.key], s.step < 1 ? 1 : 0)}{" "}
                  {s.unit ?? ""}
                </span>
              </div>
              <input
                id={`whatif-${s.key}`}
                type="range"
                min={s.min}
                max={s.max}
                step={s.step}
                value={features[s.key]}
                onChange={(e) =>
                  setFeatures((prev) => ({
                    ...prev,
                    [s.key]: Number(e.target.value),
                  }))
                }
                className="h-2 w-full cursor-pointer accent-indigo-600"
              />
            </div>
          ))}
        </div>

        {/* Impact Summary */}
        <div
          aria-live="polite"
          className="flex flex-col justify-between rounded-xl border border-indigo-100 bg-indigo-50/50 p-5 lg:col-span-4"
        >
          {error ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              {error}
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Simulated Valuation
                </p>
                <p className="mt-1 text-3xl font-bold text-slate-900">
                  {loading && !result
                    ? "Calculating..."
                    : formatCurrency(result?.adjusted_price)}
                </p>
                <p className="mt-0.5 font-mono text-xs text-slate-600">
                  {formatCurrencyExact(result?.price_per_sqft)} / sq ft
                </p>
              </div>

              <div className="rounded-lg border border-white bg-white p-3 shadow-xs">
                <p className="text-xs font-medium text-slate-500">
                  Impact vs. Baseline ({formatCurrency(result?.baseline_price)})
                </p>
                <div className="mt-1 flex items-center gap-2">
                  {isPositive ? (
                    <TrendingUp
                      className="h-4 w-4 text-emerald-600"
                      aria-hidden="true"
                    />
                  ) : (
                    <TrendingDown
                      className="h-4 w-4 text-rose-600"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={`font-mono text-base font-bold ${
                      isPositive ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {isPositive ? "+" : ""}
                    {formatCurrency(result?.price_difference)} (
                    {isPositive ? "+" : ""}
                    {(result?.percent_change ?? 0).toFixed(1)}%)
                  </span>
                </div>
              </div>
            </div>
          )}

          <p className="mt-4 text-[11px] text-slate-500">
            {loading ? "Updating ML prediction..." : "Live sensitivity synced"}
          </p>
        </div>
      </div>
    </section>
  );
}
