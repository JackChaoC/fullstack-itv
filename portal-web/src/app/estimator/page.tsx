import type { Metadata } from "next";
import { EstimatorWorkspace } from "@/components/estimator/EstimatorWorkspace";
import {
  getInitialHistoryServer,
  getModelInfoServer,
} from "@/lib/server-api";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Property Value Estimator",
  description:
    "Estimate residential property values with ML regression, inspect feature breakdowns, and compare properties side-by-side.",
};

export default async function EstimatorPage() {
  const [initialHistory, modelInfo] = await Promise.all([
    getInitialHistoryServer(),
    getModelInfoServer(),
  ]);

  return (
    <EstimatorWorkspace
      initialHistory={initialHistory}
      modelInfo={modelInfo}
    />
  );
}
