"use client";
import { ErrorState } from "@/components/ui/error-state";

/** Error boundary for every student page: readable message + retry. */
export default function StudentError({ reset }: { error: Error; reset: () => void }) {
  return <ErrorState title="We couldn’t load this page" message="Check your connection and try again." onRetry={reset} />;
}
