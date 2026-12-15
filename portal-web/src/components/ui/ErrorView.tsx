"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface ErrorViewProps {
  title?: string;
  error: Error & { digest?: string };
  reset: () => void;
}

export function ErrorView({
  title = "Something went wrong",
  error,
  reset,
}: ErrorViewProps) {
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-16 text-center"
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600">
        <AlertTriangle className="h-7 w-7" aria-hidden="true" />
      </div>
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      <p className="mt-2 text-sm text-slate-600">
        {error.message || "An unexpected error occurred while rendering this view."}
      </p>
      {error.digest && (
        <p className="mt-1 font-mono text-xs text-slate-400">
          Error ID: {error.digest}
        </p>
      )}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Try Again
        </button>
        <Link
          href="/"
          className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Return to Portal Home
        </Link>
      </div>
    </div>
  );
}
