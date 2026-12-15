"use client";

import { FEATURE_LABELS, formatCurrency } from "@/lib/format";
import type { CompareResultItem, EstimationRecord, ModelInfoResponse } from "@/types/portal";

interface FeatureBreakdownChartProps {
  record: EstimationRecord;
  modelInfo: ModelInfoResponse | null;
}

export function FeatureBreakdownChart({
  record,
  modelInfo,
}: FeatureBreakdownChartProps) {
  const entries: { label: string; value: number }[] = [];

  if (record.feature_contributions) {
    for (const [k, v] of Object.entries(record.feature_contributions)) {
      entries.push({ label: FEATURE_LABELS[k] ?? k, value: Number(v) });
    }
  } else if (modelInfo?.coefficients) {
    const featureValues: Record<string, number> = {
      square_footage: record.square_footage,
      bedrooms: record.bedrooms,
      bathrooms: record.bathrooms,
      year_built: record.year_built,
      lot_size: record.lot_size,
      distance_to_city_center: record.distance_to_city_center,
      school_rating: record.school_rating,
    };
    for (const [k, coeff] of Object.entries(modelInfo.coefficients)) {
      const val = featureValues[k] ?? 0;
      entries.push({
        label: FEATURE_LABELS[k] ?? k,
        value: coeff * val,
      });
    }
  } else {
    // Fallback relative scale visualization using property specs
    entries.push(
      { label: "Living Area (sq ft)", value: record.square_footage * 150 },
      { label: "Lot Size (sq ft)", value: record.lot_size * 5 },
      { label: "School Rating", value: record.school_rating * 12000 },
      { label: "Bedrooms", value: record.bedrooms * 18000 },
      { label: "Bathrooms", value: record.bathrooms * 22000 },
      {
        label: "City Proximity",
        value: Math.max(0, 20 - record.distance_to_city_center) * 3500,
      }
    );
  }

  const maxAbs = Math.max(...entries.map((e) => Math.abs(e.value)), 1);
  const rowHeight = 36;
  const paddingTop = 16;
  const chartHeight = paddingTop + entries.length * rowHeight + 16;
  const labelWidth = 175;
  const barMaxWidth = 260;
  const valueWidth = 95;
  const totalWidth = labelWidth + barMaxWidth + valueWidth + 24;

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${totalWidth} ${chartHeight}`}
        className="w-full min-w-[460px]"
        role="img"
        aria-label={`Feature value contribution chart for ${record.property_name}`}
      >
        {entries.map((entry, idx) => {
          const y = paddingTop + idx * rowHeight;
          const barW = Math.max(4, (Math.abs(entry.value) / maxAbs) * barMaxWidth);
          const isPositive = entry.value >= 0;
          return (
            <g key={entry.label} transform={`translate(0, ${y})`}>
              <text
                x={0}
                y={18}
                className="fill-slate-700 text-[12px] font-medium"
              >
                {entry.label}
              </text>
              <rect
                x={labelWidth}
                y={6}
                width={barMaxWidth}
                height={16}
                rx={4}
                className="fill-slate-100"
              />
              <rect
                x={labelWidth}
                y={6}
                width={barW}
                height={16}
                rx={4}
                className={isPositive ? "fill-indigo-600" : "fill-rose-500"}
              />
              <text
                x={labelWidth + barMaxWidth + 12}
                y={18}
                className="fill-slate-800 font-mono text-[11px] font-semibold"
              >
                {formatCurrency(entry.value)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

interface ComparisonBarChartProps {
  items: CompareResultItem[];
}

export function ComparisonBarChart({ items }: ComparisonBarChartProps) {
  if (items.length === 0) return null;

  const maxPrice = Math.max(...items.map((i) => i.predicted_price), 1);
  const width = 640;
  const height = 260;
  const padLeft = 72;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 48;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const barGroupW = plotW / items.length;
  const barW = Math.min(56, barGroupW * 0.55);

  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const colors = ["#4f46e5", "#059669", "#0284c7", "#d97706", "#7c3aed"];

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[480px]"
        role="img"
        aria-label="Side-by-side property valuation comparison bar chart"
      >
        {ticks.map((t) => {
          const y = padTop + plotH * (1 - t);
          return (
            <g key={t}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray={t === 0 ? undefined : "4 4"}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 font-mono text-[10px]"
              >
                {formatCurrency(maxPrice * t)}
              </text>
            </g>
          );
        })}

        {items.map((item, idx) => {
          const barH = Math.max(4, (item.predicted_price / maxPrice) * plotH);
          const x = padLeft + idx * barGroupW + (barGroupW - barW) / 2;
          const y = padTop + plotH - barH;
          const color = colors[idx % colors.length];
          const shortName =
            item.property_name.length > 14
              ? `${item.property_name.slice(0, 13)}…`
              : item.property_name;

          return (
            <g key={`${item.property_name}-${idx}`}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={6}
                fill={color}
              />
              <text
                x={x + barW / 2}
                y={y - 6}
                textAnchor="middle"
                className="fill-slate-800 font-mono text-[10px] font-semibold"
              >
                {formatCurrency(item.predicted_price)}
              </text>
              <text
                x={x + barW / 2}
                y={padTop + plotH + 18}
                textAnchor="middle"
                className="fill-slate-700 text-[11px] font-medium"
              >
                {shortName}
              </text>
              <text
                x={x + barW / 2}
                y={padTop + plotH + 33}
                textAnchor="middle"
                className="fill-slate-500 font-mono text-[10px]"
              >
                ${Math.round(item.price_per_sqft)}/sqft
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
