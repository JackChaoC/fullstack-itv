"use client";

import { ErrorView } from "@/components/ui/ErrorView";

export default function MarketAnalysisError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorView
      title="Property Market Analysis Error"
      error={error}
      reset={reset}
    />
  );
}
