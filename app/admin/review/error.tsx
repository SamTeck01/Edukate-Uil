"use client";
import { ErrorState } from "@/components/ui/error-state";

export default function ReviewError({ reset }: { error: Error; reset: () => void }) {
  return <ErrorState title="We couldn’t load the review queue" message="Check your connection and try again." onRetry={reset} />;
}
