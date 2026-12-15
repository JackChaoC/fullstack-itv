"use client";

import { ErrorView } from "@/components/ui/ErrorView";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorView title="Portal Error" error={error} reset={reset} />;
}
