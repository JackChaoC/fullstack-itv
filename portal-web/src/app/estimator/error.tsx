"use client";

import { ErrorView } from "@/components/ui/ErrorView";

export default function EstimatorError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorView
      title="Property Value Estimator Error"
      error={error}
      reset={reset}
    />
  );
}
