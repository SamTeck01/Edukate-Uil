"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Alert02Icon, Clock01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { Tabs } from "@/components/ui/tabs";
import { SummaryPanel } from "./summary-panel";
import { AskPanel, type InitialSession } from "./ask-panel";
import { retryIngest } from "./summary-actions";

type Props = {
  materialId: string; title: string; ingest: string; ingestError: string | null; isStaff: boolean;
  stored: Partial<Record<"summary" | "simple", string>>; initialTab: "summary" | "ask"; initialSession: InitialSession | null; used: number;
};

export function BuhariMaterial(p: Props) {
  const [tab, setTab] = useState(p.initialTab);
  const switchTab = (t: "summary" | "ask") => { setTab(t); try { history.replaceState(null, "", `?tab=${t}`); } catch { /* ignore */ } };
  if (p.ingest !== "ready") return <NotReady {...p} />;
  return (
    <div className="mt-4">
      <Tabs label="Buhari" value={tab} onChange={switchTab} options={[{ value: "summary", label: "Summary" }, { value: "ask", label: "Ask Buhari" }]} />
      <div className="mt-4">
        {tab === "summary"
          ? <SummaryPanel materialId={p.materialId} stored={p.stored} onAsk={() => switchTab("ask")} />
          : <AskPanel materialId={p.materialId} title={p.title} initial={p.initialSession} used={p.used} onSummary={() => switchTab("summary")} />}
      </div>
    </div>
  );
}

function NotReady({ materialId, ingest, ingestError, isStaff }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const processing = ingest === "pending" || ingest === "processing";
  const unsupported = ingest === "unsupported";
  const retry = () => start(async () => { const r = await retryIngest(materialId); if (r.ok) router.refresh(); else setErr(r.error ?? "Failed."); });
  return (
    <div role="status" className="mt-4 flex flex-col items-center rounded-[24px] bg-white px-6 py-8 text-center shadow-card">
      <span className={`flex size-14 items-center justify-center rounded-full ${processing ? "bg-mint text-mint-fg" : "bg-danger-soft text-danger"}`}><Icon icon={processing ? Clock01Icon : Alert02Icon} size={26} /></span>
      <h2 className="mt-4 text-lg font-semibold">{processing ? "Buhari is still reading this material" : unsupported ? "Buhari can’t read this file yet" : "Buhari couldn’t read this material"}</h2>
      <p className="mt-1 max-w-xs text-sm text-text-2">
        {processing ? "It usually takes a minute or two. Check back shortly." : unsupported ? (ingestError ?? "This PDF has no selectable text (it looks scanned).") : "Something went wrong while preparing it. Staff can retry."}
      </p>
      {err && <p className="mt-2 text-sm text-danger">{err}</p>}
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {isStaff && ingest === "failed" && <button type="button" onClick={retry} disabled={pending} className="flex h-11 items-center rounded-full bg-ink px-5 font-semibold text-white disabled:opacity-60">{pending ? "Retrying…" : "Retry indexing"}</button>}
        {processing && <button type="button" onClick={() => router.refresh()} className="flex h-11 items-center rounded-full bg-ink px-5 font-semibold text-white">Check again</button>}
        <Link href={`/materials/${materialId}`} className="flex h-11 items-center rounded-full px-4 font-semibold underline">Back to the material</Link>
      </div>
    </div>
  );
}
