"use client";

import { formatCurrency, formatNumber } from "@/lib/format";
import type { MarketProperty } from "@/types/portal";

interface MarketChartsProps {
  properties: MarketProperty[];
}

export function BedroomDistributionChart({ properties }: MarketChartsProps) {
  if (properties.length === 0) {
    return (
      <p className="py-12 text-center text-xs text-slate-500">
        No properties match the current filters.
      </p>
    );
  }

  const groups = new Map<number, { count: number; totalPrice: number }>();
  for (const p of properties) {
    const b = p.bedrooms;
    const cur = groups.get(b) ?? { count: 0, totalPrice: 0 };
    cur.count += 1;
    cur.totalPrice += p.price;
    groups.set(b, cur);
  }

  const data = Array.from(groups.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([bedrooms, g]) => ({
      bedrooms,
      count: g.count,
      avgPrice: g.totalPrice / g.count,
    }));

  const maxAvg = Math.max(...data.map((d) => d.avgPrice), 1);
  const width = 460;
  const height = 220;
  const padL = 62;
  const padR = 16;
  const padT = 20;
  const padB = 40;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const slotW = plotW / data.length;
  const barW = Math.min(44, slotW * 0.55);

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[340px]"
        role="img"
        aria-label="Average property price and count by bedroom count"
      >
        {[0, 0.5, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          return (
            <g key={t}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray={t === 0 ? undefined : "4 4"}
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 font-mono text-[10px]"
              >
                {formatCurrency(maxAvg * t)}
              </text>
            </g>
          );
        })}

        {data.map((d, idx) => {
          const h = Math.max(4, (d.avgPrice / maxAvg) * plotH);
          const x = padL + idx * slotW + (slotW - barW) / 2;
          const y = padT + plotH - h;
          return (
            <g key={d.bedrooms}>
              <rect x={x} y={y} width={barW} height={h} rx={5} fill="#4f46e5" />
              <text
                x={x + barW / 2}
                y={y - 5}
                textAnchor="middle"
                className="fill-slate-700 font-mono text-[9px] font-semibold"
              >
                {formatCurrency(d.avgPrice)}
              </text>
              <text
                x={x + barW / 2}
                y={padT + plotH + 16}
                textAnchor="middle"
                className="fill-slate-700 text-[11px] font-medium"
              >
                {d.bedrooms} bd
              </text>
              <text
                x={x + barW / 2}
                y={padT + plotH + 30}
                textAnchor="middle"
                className="fill-slate-400 text-[9px]"
              >
                ({d.count})
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function PriceVsSqftScatterPlot({ properties }: MarketChartsProps) {
  if (properties.length === 0) {
    return (
      <p className="py-12 text-center text-xs text-slate-500">
        No properties match the current filters.
      </p>
    );
  }

  const minSqft = Math.min(...properties.map((p) => p.square_footage));
  const maxSqft = Math.max(...properties.map((p) => p.square_footage), minSqft + 1);
  const maxPrice = Math.max(...properties.map((p) => p.price), 1);

  const width = 460;
  const height = 220;
  const padL = 62;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const sample = properties.slice(0, 180);

  return (
    <div className="space-y-2">
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[340px]"
          role="img"
          aria-label="Scatter plot of property price versus square footage"
        >
          {[0, 0.5, 1].map((t) => {
            const y = padT + plotH * (1 - t);
            return (
              <g key={t}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray={t === 0 ? undefined : "4 4"}
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 font-mono text-[10px]"
                >
                  {formatCurrency(maxPrice * t)}
                </text>
              </g>
            );
          })}

          {sample.map((p, idx) => {
            const cx =
              padL +
              ((p.square_footage - minSqft) / Math.max(1, maxSqft - minSqft)) * plotW;
            const cy = padT + plotH - (p.price / maxPrice) * plotH;
            const color =
              p.school_rating >= 8
                ? "#059669"
                : p.school_rating >= 6
                ? "#4f46e5"
                : "#d97706";
            return (
              <circle
                key={`${p.id}-${idx}`}
                cx={cx}
                cy={cy}
                r={4}
                fill={color}
                fillOpacity={0.78}
              >
                <title>
                  {`${formatNumber(p.square_footage)} sqft | ${formatCurrency(
                    p.price
                  )} | School ${p.school_rating}/10`}
                </title>
              </circle>
            );
          })}

          <text
            x={padL}
            y={height - 8}
            className="fill-slate-500 font-mono text-[10px]"
          >
            {formatNumber(minSqft)} sqft
          </text>
          <text
            x={width - padR}
            y={height - 8}
            textAnchor="end"
            className="fill-slate-500 font-mono text-[10px]"
          >
            {formatNumber(maxSqft)} sqft
          </text>
        </svg>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-4 text-[11px] text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" aria-hidden="true" />
          School ≥ 8.0
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" aria-hidden="true" />
          School 6.0–7.9
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-600" aria-hidden="true" />
          School &lt; 6.0
        </span>
      </div>
    </div>
  );
}

export function SchoolSegmentChart({ properties }: MarketChartsProps) {
  if (properties.length === 0) {
    return (
      <p className="py-12 text-center text-xs text-slate-500">
        No properties match the current filters.
      </p>
    );
  }

  const tiers = [
    { label: "Top Rated (8.0–10)", min: 8, max: 10.1, color: "#059669" },
    { label: "Good (6.0–7.9)", min: 6, max: 8, color: "#4f46e5" },
    { label: "Developing (< 6.0)", min: 0, max: 6, color: "#d97706" },
  ].map((t) => {
    const matches = properties.filter(
      (p) => p.school_rating >= t.min && p.school_rating < t.max
    );
    const avg =
      matches.length > 0
        ? matches.reduce((sum, p) => sum + p.price, 0) / matches.length
        : 0;
    return { ...t, count: matches.length, avgPrice: avg };
  });

  const maxAvg = Math.max(...tiers.map((t) => t.avgPrice), 1);

  return (
    <div className="space-y-4 py-2">
      {tiers.map((tier) => {
        const pct = Math.max(4, Math.round((tier.avgPrice / maxAvg) * 100));
        return (
          <div key={tier.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700">
                {tier.label}{" "}
                <span className="text-slate-400">({tier.count} homes)</span>
              </span>
              <span className="font-mono font-semibold text-slate-900">
                {tier.count > 0 ? formatCurrency(tier.avgPrice) : "—"}
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${tier.count > 0 ? pct : 0}%`,
                  backgroundColor: tier.color,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
