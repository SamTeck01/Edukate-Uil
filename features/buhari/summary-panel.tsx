"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Copy01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { Tabs } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/error-state";
import { parseSummary } from "@/lib/ai/buhari";
import { Orb } from "./orb";
import { getOrCreateSummary } from "./summary-actions";

type Kind = "summary" | "simple";

export function SummaryPanel({ materialId, stored, onAsk }: { materialId: string; stored: Partial<Record<Kind, string>>; onAsk: () => void }) {
  const [kind, setKind] = useState<Kind>("summary");
  const [cache, setCache] = useState(stored);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const content = cache[kind];

  const load = useCallback(async (k: Kind) => {
    setLoading(true); setError(null);
    const r = await getOrCreateSummary(materialId, k);
    if (r.ok) setCache((c) => ({ ...c, [k]: r.content })); else setError(r.error);
    setLoading(false);
  }, [materialId]);

  useEffect(() => { if (!cache[kind] && !loading && !error) void load(kind); }, [kind, cache, loading, error, load]);

  const parsed = useMemo(() => (content ? parseSummary(content) : null), [content]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(content ?? ""); toast.success("Summary copied"); } catch { toast.error("Couldn’t copy. Select the text instead."); }
  };

  return (
    <div>
      <Tabs label="Summary type" value={kind} onChange={(k) => { setKind(k); setError(null); }} options={[{ value: "summary", label: "Standard" }, { value: "simple", label: "Simpler" }]} />
      <div className="mt-4" aria-live="polite">
        {error ? (
          <ErrorState title="Couldn’t make the summary" message={error} onRetry={() => load(kind)} />
        ) : !parsed ? (
          <div role="status" className="rounded-[24px] bg-white p-5 shadow-card">
            <div className="flex items-center gap-2.5"><Orb thinking /><p className="text-sm font-semibold">Buhari is reading the material…</p></div>
            <Skeleton className="mt-4 h-4 w-full" /><Skeleton className="mt-2 h-4 w-5/6" /><Skeleton className="mt-2 h-4 w-2/3" />
          </div>
        ) : (
          <article data-testid="summary" className="rounded-[24px] bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">In short</h2>
              <button type="button" onClick={copy} aria-label="Copy summary" className="flex size-11 items-center justify-center rounded-full bg-mist active:scale-95"><Icon icon={Copy01Icon} size={18} /></button>
            </div>
            <p className="mt-1 text-[15px] leading-relaxed">{parsed.short}</p>
            <h2 className="mt-5 text-base font-semibold">Key points</h2>
            <ul className="mt-2 space-y-2.5">
              {parsed.points.map((pt, i) => (
                <li key={i} className="flex items-start gap-2 text-[15px] leading-relaxed">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-ink" />
                  <span className="flex-1">{pt.text}</span>
                  {pt.pages.length > 0 && <Link href={`/materials/${materialId}?page=${pt.pages[0]}`} className="shrink-0 rounded-full bg-mist px-2.5 py-1 text-xs font-semibold">p. {pt.pages.length > 1 ? `${pt.pages[0]}–${pt.pages.at(-1)}` : pt.pages[0]}</Link>}
                </li>
              ))}
            </ul>
            {parsed.terms.length > 0 && (<>
              <h2 className="mt-5 text-base font-semibold">Terms to know</h2>
              <ul className="mt-2 space-y-1.5 text-[15px]">{parsed.terms.map((t, i) => <li key={i}>{t.replace(/\*\*/g, "")}</li>)}</ul>
            </>)}
            <p className="mt-5 text-xs text-text-2">Made from this material only. Check page references when in doubt.</p>
          </article>
        )}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <button type="button" onClick={onAsk} className="flex h-12 items-center justify-center rounded-full bg-lime font-semibold active:scale-[0.97]">Ask about this</button>
        <Link href={`/materials/${materialId}`} className="flex h-12 items-center justify-center rounded-full bg-white font-semibold shadow-card active:scale-[0.97]">Open material</Link>
        <Link href={`/flashcards/${materialId}`} className="flex h-12 items-center justify-center rounded-full bg-white font-semibold shadow-card active:scale-[0.97]">Flashcards</Link>
        <Link href={`/quiz/${materialId}`} className="flex h-12 items-center justify-center rounded-full bg-white font-semibold shadow-card active:scale-[0.97]">Quiz me</Link>
      </div>
    </div>
  );
}
