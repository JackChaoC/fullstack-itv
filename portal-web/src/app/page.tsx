import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Calculator,
  Cpu,
  Database,
  Layers,
  Server,
} from "lucide-react";
import { getModelInfoServer, getPortalHealthServer } from "@/lib/server-api";
import { FEATURE_LABELS, formatCurrency, formatNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PortalHomePage() {
  const [health, modelInfo] = await Promise.all([
    getPortalHealthServer(),
    getModelInfoServer(),
  ]);

  const services = Object.values(health.services);
  const coeffEntries = modelInfo
    ? Object.entries(modelInfo.coefficients).sort(
        (a, b) => Math.abs(b[1]) - Math.abs(a[1])
      )
    : [];
  const maxCoeffAbs =
    coeffEntries.length > 0
      ? Math.max(...coeffEntries.map(([, v]) => Math.abs(v)), 1)
      : 1;

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero Section */}
      <section
        aria-labelledby="portal-hero-title"
        className="relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-8 text-white shadow-md sm:p-10"
      >
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/20 px-3 py-1 text-xs font-medium text-indigo-200">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Unified Next.js App Router Portal</span>
          </div>
          <h1
            id="portal-hero-title"
            className="text-3xl font-bold tracking-tight sm:text-4xl"
          >
            Real Estate Valuation &amp; Market Intelligence
          </h1>
          <p className="text-base leading-relaxed text-slate-300">
            Estimate individual residential property values with live ML predictions,
            compare properties side-by-side, and explore market segments with interactive
            sensitivity analysis and CSV/PDF reporting.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/estimator"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <Calculator className="h-4 w-4" aria-hidden="true" />
              <span>Launch Value Estimator</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/market-analysis"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-600 bg-slate-800/70 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              <span>Open Market Analysis</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Application Modules */}
      <section aria-labelledby="apps-heading" className="space-y-4">
        <h2 id="apps-heading" className="text-xl font-bold text-slate-900">
          Portal Applications
        </h2>
        <div className="grid gap-6 md:grid-cols-2">
          <Link
            href="/estimator"
            className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-indigo-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Calculator className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-xs font-medium text-slate-600">
                  App 1 &middot; /estimator
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 group-hover:text-indigo-600">
                Property Value Estimator
              </h3>
              <p className="text-sm text-slate-600">
                Submit 7 property attributes to compute ML-backed home valuations,
                inspect feature breakdowns in tabular &amp; SVG chart formats, manage
                estimation history, and compare multiple properties side-by-side.
              </p>
            </div>
            <div className="mt-5 flex items-center gap-1.5 text-sm font-semibold text-indigo-600">
              <span>Open Estimator</span>
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
          </Link>

          <Link
            href="/market-analysis"
            className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:border-emerald-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <BarChart3 className="h-6 w-6" aria-hidden="true" />
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-xs font-medium text-slate-600">
                  App 2 &middot; /market-analysis
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 group-hover:text-emerald-700">
                Property Market Analysis
              </h3>
              <p className="text-sm text-slate-600">
                Explore market segments with interactive charts, filterable &amp; sortable
                property tables, real-time &ldquo;What-If&rdquo; ML sensitivity sliders, and
                one-click CSV &amp; PDF exports.
              </p>
            </div>
            <div className="mt-5 flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
              <span>Open Market Dashboard</span>
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </div>
          </Link>
        </div>
      </section>

      {/* Live Service Health & System Architecture */}
      <section aria-labelledby="health-heading" className="grid gap-6 lg:grid-cols-5">
        {/* Service Health */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              <h2 id="health-heading" className="text-lg font-bold text-slate-900">
                Service Health
              </h2>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                health.status === "healthy"
                  ? "bg-emerald-100 text-emerald-800"
                  : health.status === "degraded"
                  ? "bg-amber-100 text-amber-800"
                  : "bg-rose-100 text-rose-800"
              }`}
            >
              {health.status.toUpperCase()}
            </span>
          </div>

          <ul className="space-y-3">
            {services.map((svc) => (
              <li
                key={svc.key}
                className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {svc.name}
                  </p>
                  <p className="truncate font-mono text-xs text-slate-500">{svc.url}</p>
                </div>
                <div className="ml-3 flex shrink-0 flex-col items-end">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      svc.status === "healthy"
                        ? "bg-emerald-100 text-emerald-800"
                        : svc.status === "degraded"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        svc.status === "healthy"
                          ? "bg-emerald-600"
                          : svc.status === "degraded"
                          ? "bg-amber-600"
                          : "bg-rose-600"
                      }`}
                      aria-hidden="true"
                    />
                    {svc.status}
                  </span>
                  {svc.latencyMs !== null && (
                    <span className="mt-1 font-mono text-[11px] text-slate-400">
                      {svc.latencyMs} ms
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* System Architecture */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-3">
          <div className="mb-4 flex items-center gap-2">
            <Server className="h-5 w-5 text-indigo-600" aria-hidden="true" />
            <h2 className="text-lg font-bold text-slate-900">
              System Architecture &amp; API Proxy Topology
            </h2>
          </div>
          <p className="mb-5 text-sm text-slate-600">
            Browser requests target same-origin Next.js Route Handlers (
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">
              /api/estimator/*
            </code>{" "}
            and{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">
              /api/market/*
            </code>
            ), which forward server-side to internal service URLs configured via
            environment variables—ensuring seamless operation in both local dev and Docker
            Compose.
          </p>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-indigo-100 bg-indigo-50/60 p-4">
              <div className="mb-2 flex items-center gap-2 text-indigo-700">
                <Layers className="h-4 w-4" aria-hidden="true" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Frontend + BFF
                </span>
              </div>
              <p className="text-sm font-semibold text-slate-900">portal-web</p>
              <p className="mt-1 font-mono text-xs text-slate-600">Port 3000</p>
              <p className="mt-2 text-xs text-slate-600">
                Next.js App Router, RSC, API Proxy Routes
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="mb-2 flex items-center gap-2 text-slate-700">
                <Database className="h-4 w-4" aria-hidden="true" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Domain APIs
                </span>
              </div>
              <p className="text-sm font-semibold text-slate-900">
                estimator &amp; market
              </p>
              <p className="mt-1 font-mono text-xs text-slate-600">Ports 8001 / 8080</p>
              <p className="mt-2 text-xs text-slate-600">
                Valuations, History, Segments, CSV Export
              </p>
            </div>

            <div className="rounded-lg border border-emerald-100 bg-emerald-50/60 p-4">
              <div className="mb-2 flex items-center gap-2 text-emerald-700">
                <Cpu className="h-4 w-4" aria-hidden="true" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  ML Inference
                </span>
              </div>
              <p className="text-sm font-semibold text-slate-900">prediction-model</p>
              <p className="mt-1 font-mono text-xs text-slate-600">Port 3003</p>
              <p className="mt-2 text-xs text-slate-600">
                Scikit-Learn Regression &amp; Model Info
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ML Model Metrics & Feature Coefficients */}
      <section
        aria-labelledby="model-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-indigo-600" aria-hidden="true" />
            <h2 id="model-heading" className="text-lg font-bold text-slate-900">
              ML Model Performance &amp; Feature Coefficients
            </h2>
          </div>
          {modelInfo && (
            <span className="rounded-full bg-indigo-50 px-3 py-1 font-mono text-xs font-semibold text-indigo-700">
              {modelInfo.model_type}
            </span>
          )}
        </div>

        {modelInfo ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">R² Score</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {modelInfo.metrics.r2_score.toFixed(4)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">MAE</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {formatCurrency(modelInfo.metrics.mae)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">RMSE</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {formatCurrency(modelInfo.metrics.rmse)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">Train Samples</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {formatNumber(modelInfo.metrics.train_samples)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">Model Intercept</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {formatCurrency(modelInfo.intercept)}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-slate-700">
                Feature Weights (Impact per Unit)
              </h3>
              <div className="space-y-2">
                {coeffEntries.map(([feature, weight]) => {
                  const pct = Math.max(
                    4,
                    Math.round((Math.abs(weight) / maxCoeffAbs) * 100)
                  );
                  const isPositive = weight >= 0;
                  return (
                    <div key={feature} className="grid items-center gap-3 sm:grid-cols-12">
                      <span className="text-xs font-medium text-slate-700 sm:col-span-3">
                        {FEATURE_LABELS[feature] ?? feature}
                      </span>
                      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 sm:col-span-7">
                        <div
                          className={`h-full rounded-full ${
                            isPositive ? "bg-indigo-600" : "bg-rose-500"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-right font-mono text-xs font-semibold text-slate-800 sm:col-span-2">
                        {isPositive ? "+" : ""}
                        {formatCurrency(weight)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
            ML Model service is currently offline or unreachable at{" "}
            <code className="font-mono text-xs">
              {health.services.ml_model.url}
            </code>
            . Start the backend services to inspect live model metrics and coefficients.
          </div>
        )}
      </section>
    </div>
  );
}
