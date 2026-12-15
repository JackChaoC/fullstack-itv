import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";

export const metadata: Metadata = {
  title: {
    default: "PropVal | Real Estate Intelligence Portal",
    template: "%s | PropVal Portal",
  },
  description:
    "Unified Real Estate Portal for ML-powered Property Value Estimation and Market Segment Analysis.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-indigo-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
        >
          Skip to main content
        </a>

        <Navbar />

        <main id="main-content" className="flex-1">
          {children}
        </main>

        <footer className="border-t border-slate-200 bg-white py-6 text-sm text-slate-500">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6 lg:px-8">
            <p>
              PropVal Real Estate Intelligence Portal — Unified Next.js App Router Platform
            </p>
            <p className="text-xs text-slate-400">
              API Proxies: <code className="font-mono">/api/estimator/*</code> &middot;{" "}
              <code className="font-mono">/api/market/*</code>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
