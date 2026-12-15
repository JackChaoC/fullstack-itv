"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Activity,
  BarChart3,
  Building2,
  Calculator,
  Home,
  Menu,
  RefreshCw,
  X,
} from "lucide-react";
import { useApiStatus } from "@/hooks/useApiStatus";

const NAV_ITEMS = [
  { href: "/", label: "Portal Home", icon: Home },
  { href: "/estimator", label: "Property Value Estimator", icon: Calculator },
  { href: "/market-analysis", label: "Market Analysis", icon: BarChart3 },
];

export function Navbar() {
  const pathname = usePathname();
  const { health, overallStatus, isLoading, refresh } = useApiStatus(30000);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);

  const statusConfig = {
    healthy: {
      dot: "bg-emerald-500",
      badge: "bg-emerald-50 text-emerald-800 border-emerald-200",
      label: "All Services Online",
    },
    degraded: {
      dot: "bg-amber-500",
      badge: "bg-amber-50 text-amber-800 border-amber-200",
      label: "Partial Connectivity",
    },
    offline: {
      dot: "bg-rose-500",
      badge: "bg-rose-50 text-rose-800 border-rose-200",
      label: "Backends Offline",
    },
  }[overallStatus];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-lg px-1 py-1 text-slate-900 transition-colors hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-base font-bold tracking-tight">PropVal</span>
              <span className="text-[11px] font-medium text-slate-500">
                Real Estate Intelligence
              </span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Main navigation" className="hidden md:flex md:items-center md:gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    isActive
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Controls: Live Status + Mobile Menu */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <button
              type="button"
              onClick={() => setStatusOpen((prev) => !prev)}
              aria-expanded={statusOpen}
              aria-haspopup="true"
              aria-label={`Backend status: ${statusConfig.label}. Click for service details.`}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${statusConfig.badge}`}
            >
              <span
                className={`h-2 w-2 rounded-full ${statusConfig.dot} ${
                  overallStatus === "healthy" ? "animate-pulse" : ""
                }`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{statusConfig.label}</span>
              <span className="sm:hidden">Status</span>
            </button>

            {statusOpen && (
              <div
                role="region"
                aria-label="Service health details"
                className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-lg"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                    <Activity className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                    <span>Service Health</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void refresh()}
                    disabled={isLoading}
                    aria-label="Refresh service health"
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`}
                      aria-hidden="true"
                    />
                    Refresh
                  </button>
                </div>

                <ul className="space-y-2 text-xs">
                  {health ? (
                    Object.values(health.services).map((svc) => (
                      <li
                        key={svc.key}
                        className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
                      >
                        <div>
                          <p className="font-medium text-slate-800">{svc.name}</p>
                          <p className="font-mono text-[11px] text-slate-500">{svc.url}</p>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            svc.status === "healthy"
                              ? "bg-emerald-100 text-emerald-800"
                              : svc.status === "degraded"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {svc.status === "healthy" && svc.latencyMs !== null
                            ? `${svc.latencyMs}ms`
                            : svc.status}
                        </span>
                      </li>
                    ))
                  ) : (
                    <li className="py-2 text-center text-slate-500">
                      Checking backend services...
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 md:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {mobileOpen && (
        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          className="border-t border-slate-200 bg-white px-4 py-3 md:hidden"
        >
          <div className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium ${
                    isActive
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
