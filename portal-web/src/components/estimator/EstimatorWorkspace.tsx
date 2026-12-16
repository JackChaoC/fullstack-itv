"use client";

import { useState } from "react";
import {
  AlertCircle,
  Calculator,
  CheckSquare,
  GitCompare,
  History,
  Plus,
  RefreshCw,
  Square,
  Trash2,
} from "lucide-react";
import { useEstimatorHistory } from "@/hooks/useEstimatorHistory";
import {
  FEATURE_LABELS,
  formatCurrency,
  formatCurrencyExact,
  formatDateTime,
  formatNumber,
} from "@/lib/format";
import {
  ComparisonBarChart,
  FeatureBreakdownChart,
} from "@/components/estimator/EstimatorCharts";
import type {
  CompareResultItem,
  EstimationRecord,
  HouseFeatures,
  ModelInfoResponse,
} from "@/types/portal";

interface EstimatorWorkspaceProps {
  initialHistory: EstimationRecord[];
  modelInfo: ModelInfoResponse | null;
}

interface FormState {
  property_name: string;
  square_footage: string;
  bedrooms: string;
  bathrooms: string;
  year_built: string;
  lot_size: string;
  distance_to_city_center: string;
  school_rating: string;
}

const DEFAULT_FORM: FormState = {
  property_name: "Oakridge Family Home",
  square_footage: "1850",
  bedrooms: "3",
  bathrooms: "2.5",
  year_built: "2004",
  lot_size: "7200",
  distance_to_city_center: "4.5",
  school_rating: "8.2",
};

const PRESETS: { label: string; data: FormState }[] = [
  {
    label: "Starter Home",
    data: {
      property_name: "Downtown Starter",
      square_footage: "1150",
      bedrooms: "2",
      bathrooms: "1.5",
      year_built: "1988",
      lot_size: "4200",
      distance_to_city_center: "2.1",
      school_rating: "7.0",
    },
  },
  {
    label: "Suburban Family",
    data: DEFAULT_FORM,
  },
  {
    label: "Luxury Estate",
    data: {
      property_name: "Hillcrest Estate",
      square_footage: "3650",
      bedrooms: "5",
      bathrooms: "4.0",
      year_built: "2019",
      lot_size: "14500",
      distance_to_city_center: "8.4",
      school_rating: "9.4",
    },
  },
];

type ValidationErrors = Partial<Record<keyof FormState, string>>;

function validateForm(form: FormState): {
  errors: ValidationErrors;
  parsed: HouseFeatures | null;
} {
  const errors: ValidationErrors = {};

  const sqft = Number(form.square_footage);
  if (!form.square_footage.trim() || Number.isNaN(sqft) || sqft <= 0) {
    errors.square_footage = "Square footage must be greater than 0.";
  }

  const beds = Number(form.bedrooms);
  if (
    !form.bedrooms.trim() ||
    Number.isNaN(beds) ||
    beds < 0 ||
    !Number.isInteger(beds)
  ) {
    errors.bedrooms = "Bedrooms must be a non-negative whole number.";
  }

  const baths = Number(form.bathrooms);
  if (!form.bathrooms.trim() || Number.isNaN(baths) || baths < 0) {
    errors.bathrooms = "Bathrooms must be 0 or greater.";
  }

  const year = Number(form.year_built);
  if (
    !form.year_built.trim() ||
    Number.isNaN(year) ||
    !Number.isInteger(year) ||
    year < 1800 ||
    year > 2100
  ) {
    errors.year_built = "Year built must be an integer between 1800 and 2100.";
  }

  const lot = Number(form.lot_size);
  if (!form.lot_size.trim() || Number.isNaN(lot) || lot <= 0) {
    errors.lot_size = "Lot size must be greater than 0.";
  }

  const dist = Number(form.distance_to_city_center);
  if (
    !form.distance_to_city_center.trim() ||
    Number.isNaN(dist) ||
    dist < 0
  ) {
    errors.distance_to_city_center = "Distance must be 0 or greater.";
  }

  const school = Number(form.school_rating);
  if (
    !form.school_rating.trim() ||
    Number.isNaN(school) ||
    school < 0 ||
    school > 10
  ) {
    errors.school_rating = "School rating must be between 0 and 10.";
  }

  if (Object.keys(errors).length > 0) {
    return { errors, parsed: null };
  }

  return {
    errors: {},
    parsed: {
      property_name: form.property_name.trim() || "Untitled Property",
      square_footage: sqft,
      bedrooms: beds,
      bathrooms: baths,
      year_built: year,
      lot_size: lot,
      distance_to_city_center: dist,
      school_rating: school,
    },
  };
}

export function EstimatorWorkspace({
  initialHistory,
  modelInfo,
}: EstimatorWorkspaceProps) {
  const {
    history,
    isLoading: historyLoading,
    error: historyError,
    refresh: refreshHistory,
    addRecord,
    deleteRecord,
  } = useEstimatorHistory(initialHistory);

  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [activeResult, setActiveResult] = useState<EstimationRecord | null>(
    initialHistory[0] ?? null
  );

  // Comparison state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [compareResults, setCompareResults] = useState<CompareResultItem[]>([]);
  const [comparing, setComparing] = useState(false);
  const [compareError, setCompareError] = useState<string | null>(null);

  const handleFieldChange = (field: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const { errors: valErrors, parsed } = validateForm(form);
    if (!parsed) {
      setErrors(valErrors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/estimator/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data.detail || data.error || `Estimation failed (${res.status})`
        );
      }

      const price = Number(data.predicted_price ?? data.estimated_price ?? 0);
      const record: EstimationRecord = {
        id: String(data.id ?? crypto.randomUUID()),
        property_name: String(data.property_name ?? parsed.property_name),
        predicted_price: price,
        price_per_sqft:
          data.price_per_sqft !== undefined
            ? Number(data.price_per_sqft)
            : price / parsed.square_footage,
        square_footage: parsed.square_footage,
        bedrooms: parsed.bedrooms,
        bathrooms: parsed.bathrooms,
        year_built: parsed.year_built,
        lot_size: parsed.lot_size,
        distance_to_city_center: parsed.distance_to_city_center,
        school_rating: parsed.school_rating,
        created_at: String(data.created_at ?? new Date().toISOString()),
        feature_contributions: data.feature_contributions,
      };

      setActiveResult(record);
      addRecord(record);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to compute property estimate"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const loadIntoForm = (rec: EstimationRecord) => {
    setForm({
      property_name: rec.property_name,
      square_footage: String(rec.square_footage),
      bedrooms: String(rec.bedrooms),
      bathrooms: String(rec.bathrooms),
      year_built: String(rec.year_built),
      lot_size: String(rec.lot_size),
      distance_to_city_center: String(rec.distance_to_city_center),
      school_rating: String(rec.school_rating),
    });
    setActiveResult(rec);
    setErrors({});
  };

  const toggleCompareSelection = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCompare = async () => {
    setCompareError(null);
    const chosen = history.filter((h) => selectedIds.includes(h.id));
    if (chosen.length < 2) {
      setCompareError("Select at least 2 properties from history to compare.");
      return;
    }

    setComparing(true);
    try {
      const payload = {
        properties: chosen.map((c) => ({
          property_name: c.property_name,
          square_footage: c.square_footage,
          bedrooms: c.bedrooms,
          bathrooms: c.bathrooms,
          year_built: c.year_built,
          lot_size: c.lot_size,
          distance_to_city_center: c.distance_to_city_center,
          school_rating: c.school_rating,
        })),
      };

      const res = await fetch("/api/estimator/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data.detail || data.error || `Comparison failed (${res.status})`
        );
      }

      const rawList = Array.isArray(data)
        ? data
        : data.comparisons ?? data.properties ?? data.results ?? [];

      const normalized: CompareResultItem[] = rawList.map(
        (item: Record<string, unknown>, idx: number) => {
          const fallback = chosen[idx];
          const feats =
            (item.features as HouseFeatures | undefined) ?? {
              property_name: fallback?.property_name,
              square_footage: fallback?.square_footage ?? 0,
              bedrooms: fallback?.bedrooms ?? 0,
              bathrooms: fallback?.bathrooms ?? 0,
              year_built: fallback?.year_built ?? 2000,
              lot_size: fallback?.lot_size ?? 0,
              distance_to_city_center: fallback?.distance_to_city_center ?? 0,
              school_rating: fallback?.school_rating ?? 0,
            };
          const price = Number(
            item.predicted_price ?? item.estimated_price ?? fallback?.predicted_price ?? 0
          );
          const sqft = Number(feats.square_footage || 1);
          return {
            property_name: String(
              item.property_name ?? feats.property_name ?? `Property ${idx + 1}`
            ),
            predicted_price: price,
            price_per_sqft: Number(item.price_per_sqft ?? price / sqft),
            features: feats,
          };
        }
      );

      setCompareResults(normalized);
    } catch (err) {
      setCompareError(
        err instanceof Error ? err.message : "Failed to compare properties"
      );
    } finally {
      setComparing(false);
    }
  };

  const addCurrentFormToCompare = () => {
    const { errors: valErrors, parsed } = validateForm(form);
    if (!parsed) {
      setErrors(valErrors);
      return;
    }
    const synthetic: EstimationRecord = {
      id: `draft-${Date.now()}`,
      property_name: parsed.property_name || "Custom Property",
      predicted_price: activeResult?.predicted_price ?? 0,
      price_per_sqft: activeResult?.price_per_sqft ?? 0,
      square_footage: parsed.square_footage,
      bedrooms: parsed.bedrooms,
      bathrooms: parsed.bathrooms,
      year_built: parsed.year_built,
      lot_size: parsed.lot_size,
      distance_to_city_center: parsed.distance_to_city_center,
      school_rating: parsed.school_rating,
      created_at: new Date().toISOString(),
    };
    addRecord(synthetic);
    setSelectedIds((prev) => [...prev, synthetic.id]);
  };

  const numericFields: {
    key: keyof FormState;
    label: string;
    step?: string;
    min?: string;
    max?: string;
    hint: string;
  }[] = [
    {
      key: "square_footage",
      label: "Square Footage (sq ft)",
      step: "10",
      min: "1",
      hint: "Must be > 0",
    },
    {
      key: "bedrooms",
      label: "Bedrooms",
      step: "1",
      min: "0",
      hint: "Whole number ≥ 0",
    },
    {
      key: "bathrooms",
      label: "Bathrooms",
      step: "0.5",
      min: "0",
      hint: "e.g., 2.5",
    },
    {
      key: "year_built",
      label: "Year Built",
      step: "1",
      min: "1800",
      max: "2100",
      hint: "1800 – 2100",
    },
    {
      key: "lot_size",
      label: "Lot Size (sq ft)",
      step: "50",
      min: "1",
      hint: "Must be > 0",
    },
    {
      key: "distance_to_city_center",
      label: "Distance to City Center (mi)",
      step: "0.1",
      min: "0",
      hint: "Miles ≥ 0",
    },
    {
      key: "school_rating",
      label: "School Rating (0–10)",
      step: "0.1",
      min: "0",
      max: "10",
      hint: "Scale 0.0 to 10.0",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
            App 1 &middot; Property Value Estimator
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            ML Property Valuation &amp; Comparison
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Enter 7 property attributes to compute a live valuation, inspect feature
            drivers, and compare multiple properties side-by-side.
          </p>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500">Presets:</span>
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setForm(preset.data);
                setErrors({});
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs hover:bg-slate-50"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Form + Active Result */}
      <div className="grid items-start gap-8 lg:grid-cols-12">
        {/* Form Card */}
        <section
          aria-labelledby="estimator-form-heading"
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
        >
          <h2 id="estimator-form-heading" className="text-lg font-bold text-slate-900">
            Property Attributes
          </h2>
          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="property_name"
                className="block text-sm font-medium text-slate-700"
              >
                Property Name <span className="text-xs text-slate-400">(optional)</span>
              </label>
              <input
                id="property_name"
                name="property_name"
                type="text"
                value={form.property_name}
                onChange={(e) => handleFieldChange("property_name", e.target.value)}
                placeholder="e.g., Maple Street Residence"
                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {numericFields.map((f) => {
                const err = errors[f.key];
                const errId = `${f.key}-error`;
                return (
                  <div key={f.key}>
                    <label
                      htmlFor={f.key}
                      className="block text-sm font-medium text-slate-700"
                    >
                      {f.label}
                    </label>
                    <input
                      id={f.key}
                      name={f.key}
                      type="number"
                      step={f.step}
                      min={f.min}
                      max={f.max}
                      value={form[f.key]}
                      onChange={(e) => handleFieldChange(f.key, e.target.value)}
                      aria-invalid={Boolean(err)}
                      aria-describedby={err ? errId : undefined}
                      className={`mt-1 block w-full rounded-lg border px-3 py-2 text-sm text-slate-900 shadow-xs focus:outline-none focus:ring-2 ${
                        err
                          ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                          : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20"
                      }`}
                    />
                    {err ? (
                      <p id={errId} role="alert" className="mt-1 text-xs text-rose-600">
                        {err}
                      </p>
                    ) : (
                      <p className="mt-1 text-[11px] text-slate-400">{f.hint}</p>
                    )}
                  </div>
                );
              })}
            </div>

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Calculator className="h-4 w-4" aria-hidden="true" />
                {submitting ? "Estimating..." : "Estimate Property Value"}
              </button>
              <button
                type="button"
                onClick={addCurrentFormToCompare}
                title="Add current inputs to comparison list"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Queue Compare
              </button>
            </div>
          </form>
        </section>

        {/* Prediction Result Panel */}
        <section
          aria-labelledby="result-heading"
          aria-live="polite"
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7"
        >
          <h2 id="result-heading" className="text-lg font-bold text-slate-900">
            Valuation Result
          </h2>

          {activeResult ? (
            <div className="mt-4 space-y-6">
              {/* Top KPIs */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                    Estimated Value
                  </p>
                  <p className="mt-1 text-2xl font-bold text-indigo-950">
                    {formatCurrency(activeResult.predicted_price)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Price / Sq Ft
                  </p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {formatCurrencyExact(activeResult.price_per_sqft)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Property
                  </p>
                  <p className="mt-1 truncate text-base font-bold text-slate-900">
                    {activeResult.property_name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {activeResult.bedrooms} bd &middot; {activeResult.bathrooms} ba &middot;{" "}
                    {formatNumber(activeResult.square_footage)} sqft
                  </p>
                </div>
              </div>

              {/* SVG Chart */}
              <div>
                <h3 className="mb-2 text-sm font-semibold text-slate-800">
                  Visual Feature Impact Breakdown
                </h3>
                <div className="rounded-lg border border-slate-100 bg-slate-50/50 p-3">
                  <FeatureBreakdownChart record={activeResult} modelInfo={modelInfo} />
                </div>
              </div>

              {/* Tabular Feature Breakdown */}
              <div>
                <h3 className="mb-2 text-sm font-semibold text-slate-800">
                  Tabular Feature Breakdown
                </h3>
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead className="bg-slate-50">
                      <tr>
                        <th
                          scope="col"
                          className="px-4 py-2.5 text-left text-xs font-semibold text-slate-600"
                        >
                          Feature
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-2.5 text-right text-xs font-semibold text-slate-600"
                        >
                          Input Value
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-2.5 text-right text-xs font-semibold text-slate-600"
                        >
                          Model Weight
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {(
                        [
                          ["square_footage", formatNumber(activeResult.square_footage)],
                          ["bedrooms", String(activeResult.bedrooms)],
                          ["bathrooms", String(activeResult.bathrooms)],
                          ["year_built", String(activeResult.year_built)],
                          ["lot_size", formatNumber(activeResult.lot_size)],
                          [
                            "distance_to_city_center",
                            `${activeResult.distance_to_city_center} mi`,
                          ],
                          ["school_rating", `${activeResult.school_rating} / 10`],
                        ] as const
                      ).map(([key, displayVal]) => (
                        <tr key={key}>
                          <td className="px-4 py-2 font-medium text-slate-800">
                            {FEATURE_LABELS[key] ?? key}
                          </td>
                          <td className="px-4 py-2 text-right font-mono text-slate-700">
                            {displayVal}
                          </td>
                          <td className="px-4 py-2 text-right font-mono text-slate-500">
                            {modelInfo?.coefficients?.[key] !== undefined
                              ? formatCurrencyExact(modelInfo.coefficients[key])
                              : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-6 flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
              <Calculator className="mb-2 h-8 w-8 text-slate-400" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-700">
                No valuation computed yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Fill out the property attributes on the left and click &ldquo;Estimate
                Property Value&rdquo;.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Estimation History */}
      <section
        aria-labelledby="history-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-indigo-600" aria-hidden="true" />
            <h2 id="history-heading" className="text-lg font-bold text-slate-900">
              Estimation History ({history.length})
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCompare()}
              disabled={comparing || selectedIds.length < 2}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <GitCompare className="h-4 w-4" aria-hidden="true" />
              {comparing
                ? "Comparing..."
                : `Compare Selected (${selectedIds.length})`}
            </button>
            <button
              type="button"
              onClick={() => void refreshHistory()}
              disabled={historyLoading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${historyLoading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              Refresh
            </button>
          </div>
        </div>

        {historyError && (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800"
          >
            {historyError}
          </div>
        )}

        {history.length > 0 ? (
          <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th scope="col" className="px-3 py-2.5 text-left text-xs font-semibold text-slate-600">
                    Compare
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-left text-xs font-semibold text-slate-600">
                    Property
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right text-xs font-semibold text-slate-600">
                    Estimated Price
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right text-xs font-semibold text-slate-600">
                    $/SqFt
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right text-xs font-semibold text-slate-600">
                    Specs
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-left text-xs font-semibold text-slate-600">
                    Date
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right text-xs font-semibold text-slate-600">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {history.map((rec) => {
                  const isSelected = selectedIds.includes(rec.id);
                  return (
                    <tr key={rec.id} className={isSelected ? "bg-indigo-50/40" : undefined}>
                      <td className="px-3 py-2.5">
                        <button
                          type="button"
                          onClick={() => toggleCompareSelection(rec.id)}
                          aria-pressed={isSelected}
                          aria-label={`Select ${rec.property_name} for comparison`}
                          className="text-indigo-600 hover:text-indigo-800"
                        >
                          {isSelected ? (
                            <CheckSquare className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Square className="h-4 w-4 text-slate-400" aria-hidden="true" />
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-2.5 font-medium text-slate-900">
                        {rec.property_name}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold text-slate-900">
                        {formatCurrency(rec.predicted_price)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-600">
                        {formatCurrencyExact(rec.price_per_sqft)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-xs text-slate-600">
                        {rec.bedrooms}bd / {rec.bathrooms}ba &middot;{" "}
                        {formatNumber(rec.square_footage)} sqft
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-500">
                        {formatDateTime(rec.created_at)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => loadIntoForm(rec)}
                            className="rounded px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
                          >
                            Load
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteRecord(rec.id)}
                            aria-label={`Delete ${rec.property_name}`}
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">
            No saved estimates yet. Submit a property valuation above to populate history.
          </p>
        )}
      </section>

      {/* Side-by-Side Comparison View */}
      <section
        aria-labelledby="compare-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center gap-2">
          <GitCompare className="h-5 w-5 text-emerald-600" aria-hidden="true" />
          <h2 id="compare-heading" className="text-lg font-bold text-slate-900">
            Side-by-Side Property Comparison
          </h2>
        </div>

        {compareError && (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
          >
            {compareError}
          </div>
        )}

        {compareResults.length > 0 ? (
          <div className="mt-5 space-y-6">
            <ComparisonBarChart items={compareResults} />

            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th
                      scope="col"
                      className="px-4 py-2.5 text-left text-xs font-semibold text-slate-600"
                    >
                      Metric
                    </th>
                    {compareResults.map((item, idx) => (
                      <th
                        key={`${item.property_name}-${idx}`}
                        scope="col"
                        className="px-4 py-2.5 text-right text-xs font-semibold text-slate-900"
                      >
                        {item.property_name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  <tr className="bg-indigo-50/40 font-semibold">
                    <td className="px-4 py-2.5 text-slate-800">Estimated Price</td>
                    {compareResults.map((item, idx) => (
                      <td
                        key={idx}
                        className="px-4 py-2.5 text-right font-mono text-indigo-900"
                      >
                        {formatCurrency(item.predicted_price)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 text-slate-700">Price / Sq Ft</td>
                    {compareResults.map((item, idx) => (
                      <td key={idx} className="px-4 py-2.5 text-right font-mono text-slate-800">
                        {formatCurrencyExact(item.price_per_sqft)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 text-slate-700">Square Footage</td>
                    {compareResults.map((item, idx) => (
                      <td key={idx} className="px-4 py-2.5 text-right font-mono text-slate-700">
                        {formatNumber(item.features.square_footage)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 text-slate-700">Bedrooms / Bathrooms</td>
                    {compareResults.map((item, idx) => (
                      <td key={idx} className="px-4 py-2.5 text-right font-mono text-slate-700">
                        {item.features.bedrooms} / {item.features.bathrooms}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 text-slate-700">Year Built</td>
                    {compareResults.map((item, idx) => (
                      <td key={idx} className="px-4 py-2.5 text-right font-mono text-slate-700">
                        {item.features.year_built}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 text-slate-700">Lot Size (sq ft)</td>
                    {compareResults.map((item, idx) => (
                      <td key={idx} className="px-4 py-2.5 text-right font-mono text-slate-700">
                        {formatNumber(item.features.lot_size)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 text-slate-700">City Distance (mi)</td>
                    {compareResults.map((item, idx) => (
                      <td key={idx} className="px-4 py-2.5 text-right font-mono text-slate-700">
                        {item.features.distance_to_city_center}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 text-slate-700">School Rating</td>
                    {compareResults.map((item, idx) => (
                      <td key={idx} className="px-4 py-2.5 text-right font-mono text-slate-700">
                        {item.features.school_rating} / 10
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-500">
            Select 2 or more properties from Estimation History above and click
            &ldquo;Compare Selected&rdquo; to view a side-by-side valuation chart and
            attribute table.
          </p>
        )}
      </section>
    </div>
  );
}
