"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Cancel01Icon, Cards02Icon, CheckmarkCircle02Icon, Download04Icon, Flag02Icon, Link01Icon, SparklesIcon, Target02Icon, TextIcon, ThumbsUpIcon, ArrowRight01Icon,
} from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { reportMaterial, setCompleted, setUseful } from "./actions";
import { REPORT_REASONS } from "./labels";

type Props = { materialId: string; title: string; canDownload: boolean; completed: boolean; voted: boolean; usefulCount: number };

export function MaterialActions({ materialId, title, canDownload, completed, voted, usefulCount }: Props) {
  const [done, setDone] = useOptimistic(completed);
  const [useful, setUsefulOpt] = useOptimistic({ on: voted, count: usefulCount });
  const [, start] = useTransition();
  const [reporting, setReporting] = useState(false);
  const buhari = (mode: string) => `/buhari?material=${materialId}&mode=${mode}`;

  const toggleDone = () => start(async () => {
    const next = !done; setDone(next);
    const r = await setCompleted(materialId, next);
    if (!r.ok) toast.error("Couldn’t update. Try again."); else toast.success(next ? "Marked as completed" : "Marked as in progress");
  });
  const toggleUseful = () => start(async () => {
    const next = !useful.on; setUsefulOpt({ on: next, count: useful.count + (next ? 1 : -1) });
    const r = await setUseful(materialId, next);
    if (!r.ok) toast.error("Couldn’t save. Try again.");
  });
  const share = async () => {
    const url = window.location.href.split("?")[0];
    try {
      if (navigator.share) await navigator.share({ title, url });
      else { await navigator.clipboard.writeText(url); toast.success("Link copied"); }
    } catch { /* user cancelled */ }
  };

  const tile = "flex flex-col items-center gap-1.5 rounded-[18px] bg-white py-3 text-xs font-semibold shadow-card";
  return (
    <div className="mt-4 rounded-t-[28px]">
      <Link href={buhari("ask")} className="lift flex items-center gap-3 rounded-[22px] bg-ink p-3.5 text-white">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#C8FA9E,var(--lime)_70%)] text-ink"><Icon icon={SparklesIcon} /></span>
        <span className="flex-1"><span className="block font-semibold">Ask Buhari about this material</span><span className="block text-xs text-[#B9C1BB]">Answers come from this material only</span></span>
        <span className="flex size-9 items-center justify-center rounded-full bg-white/10"><Icon icon={ArrowRight01Icon} size={18} className="nudge" /></span>
      </Link>

      <div className="mt-2.5 grid grid-cols-4 gap-2">
        <Link href={buhari("summary")} className={tile}><span className="flex size-9 items-center justify-center rounded-full bg-mint text-mint-fg"><Icon icon={TextIcon} size={18} /></span>Summarise</Link>
        <Link href={buhari("flashcards")} className={tile}><span className="flex size-9 items-center justify-center rounded-full bg-peach text-peach-fg"><Icon icon={Cards02Icon} size={18} /></span>Flashcards</Link>
        <Link href={buhari("quiz")} className={tile}><span className="flex size-9 items-center justify-center rounded-full bg-teal text-teal-fg"><Icon icon={Target02Icon} size={18} /></span>Quiz me</Link>
        {canDownload ? (
          <a href={`/api/materials/${materialId}/file?download=1`} className={tile}><span className="flex size-9 items-center justify-center rounded-full bg-lavender text-lavender-fg"><Icon icon={Download04Icon} size={18} /></span>Download</a>
        ) : (
          <span className={cn(tile, "text-grey-text")} title="The uploader turned off downloads"><span className="flex size-9 items-center justify-center rounded-full bg-surface-2"><Icon icon={Download04Icon} size={18} /></span>No download</span>
        )}
      </div>

      <div className="mt-2.5 flex gap-2">
        <button type="button" onClick={toggleDone} aria-pressed={done}
          className={cn("relative flex h-12 flex-1 items-center justify-center gap-2 overflow-hidden rounded-full font-semibold", done ? "text-ink" : "bg-ink text-white")}>
          {done && <motion.span aria-hidden="true" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }} className="absolute inset-0 origin-left bg-lime" />}
          <span className="relative flex items-center gap-2"><Icon key={String(done)} icon={CheckmarkCircle02Icon} size={18} className={done ? "draw" : undefined} />{done ? "Completed" : "Mark as completed"}</span>
        </button>
        <button type="button" onClick={toggleUseful} aria-pressed={useful.on} aria-label={`Mark as useful (${useful.count})`}
          className={cn("flex h-12 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold shadow-card", useful.on ? "bg-lime-soft text-[#2F5A20]" : "bg-white")}>
          <Icon icon={ThumbsUpIcon} size={18} />{useful.count}
        </button>
        <button type="button" onClick={share} aria-label="Share link" className="flex size-12 items-center justify-center rounded-full bg-white shadow-card"><Icon icon={Link01Icon} size={18} /></button>
        <button type="button" onClick={() => setReporting(true)} aria-label="Report material" className="flex size-12 items-center justify-center rounded-full bg-white shadow-card"><Icon icon={Flag02Icon} size={18} /></button>
      </div>

      <ReportDialog open={reporting} onClose={() => setReporting(false)} materialId={materialId} />
    </div>
  );
}

function ReportDialog({ open, onClose, materialId }: { open: boolean; onClose: () => void; materialId: string }) {
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason) return setError("Choose a reason");
    start(async () => {
      const r = await reportMaterial({ materialId, reason: reason as (typeof REPORT_REASONS)[number], details });
      if (!r.ok) return setError(r.error ?? "Something went wrong");
      toast.success("Report sent. Thank you — a moderator will review it.");
      setReason(""); setDetails(""); setError(null); onClose();
    });
  };
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <motion.div aria-hidden="true" onClick={onClose} className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="report-title"
            className="relative w-full max-w-lg rounded-t-[30px] bg-white px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-5 sm:mb-6 sm:rounded-[30px]"
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%", transition: { duration: 0.22 } }} transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}>
            <div className="flex items-center justify-between">
              <h2 id="report-title" className="text-xl font-semibold">Report material</h2>
              <button type="button" onClick={onClose} aria-label="Close" className="flex size-11 items-center justify-center rounded-full bg-surface-2"><Icon icon={Cancel01Icon} size={18} /></button>
            </div>
            <fieldset className="mt-3">
              <legend className="mb-2 text-sm font-semibold">What’s wrong?</legend>
              <div className="flex flex-wrap gap-2">
                {REPORT_REASONS.map((r) => (
                  <label key={r} className={cn("cursor-pointer rounded-full border px-3.5 py-2.5 text-sm font-semibold", reason === r ? "border-ink bg-ink text-white" : "border-line bg-white")}>
                    <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => { setReason(r); setError(null); }} className="sr-only" />{r}
                  </label>
                ))}
              </div>
            </fieldset>
            <label htmlFor="report-details" className="mb-1.5 mt-4 block text-sm font-semibold">Details (optional)</label>
            <textarea id="report-details" value={details} onChange={(e) => setDetails(e.target.value)} maxLength={1000} rows={3}
              className="field-glow w-full rounded-2xl border-[1.5px] border-line p-3 text-base outline-none" />
            {error && <p role="alert" className="msg-in mt-2 text-sm text-danger">{error}</p>}
            <Button type="submit" loading={pending} loadingLabel="Sending" className="mt-4 w-full">Send report</Button>
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  );
}
