import type { Metadata } from "next";
import { MarketDashboard } from "@/components/market/MarketDashboard";
import { getInitialMarketDataServer } from "@/lib/server-api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Property Market Analysis",
  description:
    "Interactive residential market dashboard with segment filters, ML what-if sensitivity analysis, and CSV/PDF exports.",
};

export default async function MarketAnalysisPage() {
  const { summary, properties } = await getInitialMarketDataServer();

  return (
    <MarketDashboard
      initialSummary={summary}
      initialProperties={properties}
    />
  );
}
