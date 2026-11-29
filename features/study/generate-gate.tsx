"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ErrorState } from "@/components/ui/error-state";
import { LogoLoader } from "@/components/ui/logo-loader";
import { ensureStudySet } from "./actions";

/** First open of a material's deck/quiz: Buhari generates it once from the material, then everyone reuses it. */
export function GenerateGate({ materialId, kind }: { materialId: string; kind: "flashcards" | "quiz" }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);
  const run = useCallback(async () => {
    setError(null);
    const r = await ensureStudySet(materialId, kind);
    if (r.ok) router.refresh(); else setError(r.error);
  }, [materialId, kind, router]);
  useEffect(() => { if (!started.current) { started.current = true; void run(); } }, [run]);

  if (error) return <ErrorState title="Could not prepare this yet" message={error} onRetry={() => void run()} />;
  return (
    <div role="status" className="flex flex-col items-center rounded-[24px] bg-white px-6 py-10 text-center shadow-card">
      <LogoLoader label={kind === "flashcards" ? "Making flashcards" : "Writing questions"} />
      <h2 className="mt-4 text-lg font-semibold">Buhari is preparing your {kind === "flashcards" ? "flashcards" : "quiz"}</h2>
      <p className="mt-1 max-w-xs text-sm text-text-2">Built from this material only. This happens once and can take up to a minute.</p>
    </div>
  );
}
