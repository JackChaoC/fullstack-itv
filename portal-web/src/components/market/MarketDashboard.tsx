"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowDownUp,
  ArrowUp,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Filter,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { jsPDF } from "jspdf";
import { useDebounce } from "@/hooks/useDebounce";
import { formatCurrency, formatCurrencyExact, formatNumber } from "@/lib/format";
import { normalizeMarketProperties, normalizeMarketSummary } from "@/lib/server-api";
import {
  BedroomDistributionChart,
  PriceVsSqftScatterPlot,
  SchoolSegmentChart,
} from "@/components/market/MarketCharts";
import { WhatIfTool } from "@/components/market/WhatIfTool";
import type {
  MarketFilters,
  MarketProperty,
  MarketSummary,
} from "@/types/portal";

interface MarketDashboardProps {
  initialSummary: MarketSummary | null;
  initialProperties: MarketProperty[];
}

const DEFAULT_FILTERS: MarketFilters = {
  bedrooms: "",
  minPrice: "",
  maxPrice: "",
  minSqft: "",
  maxSqft: "",
  minSchoolRating: "",
  maxSchoolRating: "",
  search: "",
};

type SortField =
  | "id"
  | "price"
  | "square_footage"
  | "bedrooms"
  | "bathrooms"
  | "year_built"
  | "school_rating"
  | "price_per_sqft";

function buildFilterQuery(filters: MarketFilters): string {
  const params = new URLSearchParams();
  if (filters.bedrooms) params.set("bedrooms", filters.bedrooms);
  if (filters.minPrice) params.set("minPrice", filters.minPrice);
  if (filters.maxPrice) params.set("maxPrice", filters.maxPrice);
  if (filters.minSqft) params.set("minSqft", filters.minSqft);
  if (filters.maxSqft) params.set("maxSqft", filters.maxSqft);
  if (filters.minSchoolRating)
    params.set("minSchoolRating", filters.minSchoolRating);
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function MarketDashboard({
  initialSummary,
  initialProperties,
}: MarketDashboardProps) {
  const [filters, setFilters] = useState<MarketFilters>(DEFAULT_FILTERS);
  const debouncedFilters = useDebounce(filters, 300);

  const [properties, setProperties] =
    useState<MarketProperty[]>(initialProperties);
  const [summary, setSummary] = useState<MarketSummary | null>(initialSummary);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [sortField, setSortField] = useState<SortField>("price");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const fetchFiltered = async (f: MarketFilters) => {
    setLoading(true);
    setFetchError(null);
    const qs = buildFilterQuery(f);
    try {
      const [propsRes, sumRes] = await Promise.all([
        fetch(`/api/market/properties${qs}`, { cache: "no-store" }),
        fetch(`/api/market/summary${qs}`, { cache: "no-store" }),
      ]);

      if (!propsRes.ok) {
        const body = await propsRes.json().catch(() => ({}));
        throw new Error(
          body.error || `Failed to fetch properties (${propsRes.status})`
        );
      }

      const propsData = await propsRes.json();
      setProperties(normalizeMarketProperties(propsData));

      if (sumRes.ok) {
        const sumData = await sumRes.json();
        setSummary(normalizeMarketSummary(sumData));
      }
      setPage(1);
    } catch (err) {
      setFetchError(
        err instanceof Error ? err.message : "Unable to load market data"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const isDefault =
      JSON.stringify(debouncedFilters) === JSON.stringify(DEFAULT_FILTERS);
    if (isDefault && initialProperties.length > 0) {
      return;
    }
    void fetchFiltered(debouncedFilters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedFilters]);

  // Client-side filter & sort refinement
  const filteredAndSorted = useMemo(() => {
    const filtered = properties.filter((p) => {
      if (filters.bedrooms) {
        const b = Number(filters.bedrooms);
        if (filters.bedrooms === "5+" ? p.bedrooms < 5 : p.bedrooms !== b) {
          return false;
        }
      }
      if (filters.minPrice && p.price < Number(filters.minPrice)) return false;
      if (filters.maxPrice && p.price > Number(filters.maxPrice)) return false;
      if (filters.minSqft && p.square_footage < Number(filters.minSqft))
        return false;
      if (filters.maxSqft && p.square_footage > Number(filters.maxSqft))
        return false;
      if (
        filters.minSchoolRating &&
        p.school_rating < Number(filters.minSchoolRating)
      )
        return false;
      if (
        filters.maxSchoolRating &&
        p.school_rating > Number(filters.maxSchoolRating)
      )
        return false;
      if (filters.search.trim()) {
        const q = filters.search.trim().toLowerCase();
        const text = `${p.property_name ?? ""} ${p.id} ${p.year_built}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      const getVal = (item: MarketProperty) => {
        if (sortField === "id") {
          return Number(item.id ?? 0);
        }
        if (sortField === "price_per_sqft") {
          return (
            item.price_per_sqft ??
            item.price / Math.max(1, item.square_footage)
          );
        }
        return Number(item[sortField] ?? 0);
      };
      const av = getVal(a);
      const bv = getVal(b);
      return sortDir === "asc" ? av - bv : bv - av;
    });
  }, [properties, filters, sortField, sortDir]);

  const computedKpis = useMemo(() => {
    const count = filteredAndSorted.length;
    if (count === 0) {
      return {
        total: summary?.total_properties ?? 0,
        avgPrice: summary?.avg_price ?? 0,
        medianPrice: summary?.median_price ?? 0,
        avgPps: summary?.avg_price_per_sqft ?? 0,
        avgSchool: summary?.avg_school_rating ?? 0,
      };
    }
    const prices = filteredAndSorted.map((p) => p.price).sort((a, b) => a - b);
    const totalPrice = prices.reduce((s, v) => s + v, 0);
    const totalSqft = filteredAndSorted.reduce(
      (s, p) => s + p.square_footage,
      0
    );
    const totalSchool = filteredAndSorted.reduce(
      (s, p) => s + p.school_rating,
      0
    );
    const mid = Math.floor(count / 2);
    const median =
      count % 2 === 0 ? (prices[mid - 1] + prices[mid]) / 2 : prices[mid];

    return {
      total: count,
      avgPrice: totalPrice / count,
      medianPrice: median,
      avgPps: totalSqft > 0 ? totalPrice / totalSqft : 0,
      avgSchool: totalSchool / count,
    };
  }, [filteredAndSorted, summary]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSorted.length / pageSize)
  );
  const pagedRows = filteredAndSorted.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  };

  const handleExportCsv = () => {
    const qs = buildFilterQuery(filters);
    window.location.href = `/api/market/export/csv${qs}`;
  };

  const handleExportPdf = () => {
    const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
    doc.setFontSize(18);
    doc.text("PropVal Property Market Analysis Report", 40, 48);

    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 40, 66);

    doc.setTextColor(20);
    doc.setFontSize(12);
    doc.text("Segment Summary KPIs", 40, 96);
    doc.setFontSize(10);
    doc.text(
      `Total Properties: ${formatNumber(computedKpis.total)}   |   Avg Price: ${formatCurrency(
        computedKpis.avgPrice
      )}   |   Median Price: ${formatCurrency(computedKpis.medianPrice)}`,
      40,
      114
    );
    doc.text(
      `Avg Price / Sq Ft: ${formatCurrencyExact(
        computedKpis.avgPps
      )}   |   Avg School Rating: ${computedKpis.avgSchool.toFixed(1)} / 10`,
      40,
      130
    );

    doc.setFontSize(12);
    doc.text("Top Matching Properties (up to 25)", 40, 162);

    let y = 184;
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("ID / Name", 40, y);
    doc.text("Price", 190, y);
    doc.text("SqFt", 265, y);
    doc.text("Bd/Ba", 325, y);
    doc.text("Built", 385, y);
    doc.text("School", 440, y);
    doc.text("$/SqFt", 500, y);

    doc.setFont("helvetica", "normal");
    y += 14;
    for (const row of filteredAndSorted.slice(0, 25)) {
      if (y > 780) break;
      const label = (row.property_name || `Property #${row.id}`).slice(0, 24);
      const pps =
        row.price_per_sqft ?? row.price / Math.max(1, row.square_footage);
      doc.text(label, 40, y);
      doc.text(formatCurrency(row.price), 190, y);
      doc.text(formatNumber(row.square_footage), 265, y);
      doc.text(`${row.bedrooms}/${row.bathrooms}`, 325, y);
      doc.text(String(row.year_built), 385, y);
      doc.text(`${row.school_rating}/10`, 440, y);
      doc.text(formatCurrencyExact(pps), 500, y);
      y += 16;
    }

    doc.save("propval-market-analysis.pdf");
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Header + Export Controls */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            App 2 &middot; Property Market Analysis
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Market Segments, Sensitivity &amp; Exports
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Filter residential listings, visualize price distributions, run ML
            &ldquo;What-If&rdquo; simulations, and export CSV or PDF reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void fetchFiltered(filters)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-xs hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Export PDF
          </button>
        </div>
      </div>

      {fetchError && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
        >
          {fetchError}
        </div>
      )}

      {/* KPI Strip */}
      <section aria-label="Market summary metrics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Matching Properties</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {formatNumber(computedKpis.total)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Average Price</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {formatCurrency(computedKpis.avgPrice)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Median Price</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {formatCurrency(computedKpis.medianPrice)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Avg Price / Sq Ft</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {formatCurrencyExact(computedKpis.avgPps)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Avg School Rating</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {computedKpis.avgSchool ? `${computedKpis.avgSchool.toFixed(1)} / 10` : "—"}
          </p>
        </div>
      </section>

      {/* Segment Filters */}
      <section
        aria-labelledby="filters-heading"
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            <h2 id="filters-heading" className="text-base font-bold text-slate-900">
              Segment Filters
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setFilters(DEFAULT_FILTERS)}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-indigo-600"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Clear Filters
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7">
          <div>
            <label htmlFor="filter-bedrooms" className="block text-xs font-medium text-slate-600">
              Bedrooms
            </label>
            <select
              id="filter-bedrooms"
              value={filters.bedrooms}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, bedrooms: e.target.value }))
              }
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
            >
              <option value="">All</option>
              <option value="1">1 Bed</option>
              <option value="2">2 Beds</option>
              <option value="3">3 Beds</option>
              <option value="4">4 Beds</option>
              <option value="5+">5+ Beds</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-min-price" className="block text-xs font-medium text-slate-600">
              Min Price ($)
            </label>
            <input
              id="filter-min-price"
              type="number"
              placeholder="100000"
              value={filters.minPrice}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, minPrice: e.target.value }))
              }
              className="mt-1 block w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="filter-max-price" className="block text-xs font-medium text-slate-600">
              Max Price ($)
            </label>
            <input
              id="filter-max-price"
              type="number"
              placeholder="900000"
              value={filters.maxPrice}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))
              }
              className="mt-1 block w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="filter-min-sqft" className="block text-xs font-medium text-slate-600">
              Min Sq Ft
            </label>
            <input
              id="filter-min-sqft"
              type="number"
              placeholder="800"
              value={filters.minSqft}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, minSqft: e.target.value }))
              }
              className="mt-1 block w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="filter-max-sqft" className="block text-xs font-medium text-slate-600">
              Max Sq Ft
            </label>
            <input
              id="filter-max-sqft"
              type="number"
              placeholder="4500"
              value={filters.maxSqft}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, maxSqft: e.target.value }))
              }
              className="mt-1 block w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="filter-min-school" className="block text-xs font-medium text-slate-600">
              Min School (0–10)
            </label>
            <input
              id="filter-min-school"
              type="number"
              step="0.5"
              min="0"
              max="10"
              placeholder="6.0"
              value={filters.minSchoolRating}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  minSchoolRating: e.target.value,
                }))
              }
              className="mt-1 block w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="filter-search" className="block text-xs font-medium text-slate-600">
              Search / Year
            </label>
            <input
              id="filter-search"
              type="text"
              placeholder="ID, name, year..."
              value={filters.search}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, search: e.target.value }))
              }
              className="mt-1 block w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-900"
            />
          </div>
        </div>
      </section>

      {/* Visualizations */}
      <section
        aria-label="Market visualizations"
        className="grid gap-6 lg:grid-cols-3"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-sm font-bold text-slate-900">
            Average Price by Bedrooms
          </h3>
          <BedroomDistributionChart properties={filteredAndSorted} />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-sm font-bold text-slate-900">
            Price vs. Square Footage
          </h3>
          <PriceVsSqftScatterPlot properties={filteredAndSorted} />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-sm font-bold text-slate-900">
            School Rating Segments
          </h3>
          <SchoolSegmentChart properties={filteredAndSorted} />
        </div>
      </section>

      {/* What-If Analysis Tool */}
      <WhatIfTool />

      {/* Sortable & Filterable Data Table */}
      <section
        aria-labelledby="table-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 id="table-heading" className="text-lg font-bold text-slate-900">
            Property Listings ({filteredAndSorted.length})
          </h2>
          <p className="text-xs text-slate-500">
            Page {page} of {totalPages}
          </p>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                {(
                  [
                    ["id", "Property", "Property ID and listing label (click to sort)", "left"],
                    ["price", "Price", "Listed sale price in USD (click to sort)", "right"],
                    ["price_per_sqft", "$/SqFt", "Price per square foot: Price ÷ Living Area (click to sort)", "right"],
                    ["square_footage", "Sq Ft", "Interior living area in square feet (click to sort)", "right"],
                    ["bedrooms", "Beds", "Total number of bedrooms (click to sort)", "right"],
                    ["bathrooms", "Baths", "Total number of bathrooms (click to sort)", "right"],
                    ["year_built", "Year", "Year the property was built (click to sort)", "right"],
                    ["school_rating", "School", "Nearby school district rating out of 10 (click to sort)", "right"],
                  ] as [SortField, string, string, "left" | "right"][]
                ).map(([field, label, tooltip, align]) => {
                  const active = sortField === field;
                  const sortLabel = active
                    ? sortDir === "asc"
                      ? "Ascending"
                      : "Descending"
                    : "Not sorted";
                  return (
                    <th
                      key={field}
                      scope="col"
                      aria-sort={
                        active
                          ? sortDir === "asc"
                            ? "ascending"
                            : "descending"
                          : "none"
                      }
                      className={`px-4 py-2.5 text-xs font-semibold text-slate-600 ${
                        align === "left" ? "text-left" : "text-right"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSort(field)}
                        title={`${tooltip} — Current: ${sortLabel}`}
                        aria-label={`${label}: ${tooltip}. Current sort: ${sortLabel}`}
                        className={`inline-flex cursor-pointer items-center gap-1 hover:text-indigo-600 ${
                          active ? "text-indigo-700" : ""
                        }`}
                      >
                        <span>{label}</span>
                        {active ? (
                          sortDir === "asc" ? (
                            <ArrowUp className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                          ) : (
                            <ArrowDown className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowDownUp className="h-3 w-3 text-slate-400" aria-hidden="true" />
                        )}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {pagedRows.length > 0 ? (
                pagedRows.map((row, idx) => {
                  const pps =
                    row.price_per_sqft ??
                    row.price / Math.max(1, row.square_footage);
                  return (
                    <tr key={`${row.id}-${idx}`} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-medium text-slate-900">
                        {row.property_name || `Property #${row.id}`}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-semibold text-slate-900">
                        {formatCurrency(row.price)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-600">
                        {formatCurrencyExact(pps)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-700">
                        {formatNumber(row.square_footage)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-700">
                        {row.bedrooms}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-700">
                        {row.bathrooms}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-700">
                        {row.year_built}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-700">
                        {row.school_rating}/10
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-8 text-center text-sm text-slate-500"
                  >
                    No properties found matching the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => {
                const isActive = pageNum === page;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    aria-label={`Page ${pageNum}`}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => setPage(pageNum)}
                    className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 text-xs font-semibold transition-colors ${
                      isActive
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}

              <button
                type="button"
                aria-label="Next page"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <span className="text-xs text-slate-600">
              Page {page} of {totalPages} &middot; Showing {(page - 1) * pageSize + 1}–
              {Math.min(page * pageSize, filteredAndSorted.length)} of{" "}
              {filteredAndSorted.length}
            </span>
          </div>
        )}
      </section>
    </div>
  );
}
