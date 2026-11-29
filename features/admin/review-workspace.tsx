"use client";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Tabs } from "@/components/ui/tabs";
import { ViewerSection } from "@/features/materials/viewer-section";
import { MATERIAL_TYPE } from "@/features/materials/labels";
import { timeAgo } from "@/lib/format";
import { Constants, type Enums } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";
import { findDuplicates, reviewMaterial, type Duplicate } from "./review-actions";

export type QueueItem = {
  id: string; title: string; courseCode: string; uploader: string; createdAt: string; resubmitted: boolean;
  dupCount: number; dupBest: number; courseId: string; type: Enums<"material_type">; session: string;
  fileName: string; fileSize: number; pages: number | null;
};
type Course = { id: string; code: string; title: string };
type Decision = "approve" | "correction" | "reject";

const field = "h-11 w-full rounded-[14px] border-[1.5px] border-white bg-white px-3 text-sm shadow-card outline-none focus:border-lime";
const typing = (t: EventTarget | null) => t instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);

export function ReviewWorkspace({ items, courses, loadError }: { items: QueueItem[]; courses: Course[]; loadError: string | null }) {
  const router = useRouter();
  const [list, setList] = useState(items);
  const [tab, setTab] = useState<"pending" | "resubmitted" | "duplicates">("pending");
  const [selected, setSelected] = useState<string | null>(items[0]?.id ?? null);
  const n = (f: (i: QueueItem) => boolean) => list.filter(f).length;
  const shown = useMemo(() => list.filter((i) => tab === "pending" ? !i.resubmitted : tab === "resubmitted" ? i.resubmitted : i.dupCount > 0), [list, tab]);
  const current = shown.find((i) => i.id === selected) ?? shown[0] ?? null;

  const move = useCallback((d: number) => {
    if (!shown.length) return;
    const i = Math.max(0, shown.findIndex((x) => x.id === current?.id));
    setSelected(shown[Math.min(Math.max(i + d, 0), shown.length - 1)].id);
  }, [shown, current]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "j") move(1);
      if (e.key === "k") move(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move]);

  const done = (id: string) => {
    const i = shown.findIndex((x) => x.id === id);
    const next = shown[i + 1] ?? shown[i - 1] ?? null;
    setList((l) => l.filter((x) => x.id !== id));
    setSelected(next?.id ?? null);
    router.refresh();
  };

  if (loadError) return <ErrorState title="We couldn’t load the review queue" message={loadError} onRetry={() => router.refresh()} />;
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[34px] font-medium tracking-[-0.035em]">Review queue</h1>
          <p className="text-text-2">{list.length} waiting · oldest first · keys: A approve, C correction, R reject, J/K move</p>
        </div>
        <Tabs label="Queue filter" value={tab} onChange={setTab} options={[
          { value: "pending", label: `Pending ${n((i) => !i.resubmitted)}` },
          { value: "resubmitted", label: `Resubmitted ${n((i) => i.resubmitted)}` },
          { value: "duplicates", label: `Duplicates ${n((i) => i.dupCount > 0)}` },
        ]} />
      </header>
      {list.length === 0 ? (
        <div className="max-w-xl"><EmptyState icon={CheckmarkCircle02Icon} title="All caught up" description="No uploads are waiting for review. New student uploads appear here." action={{ label: "Open the library", href: "/library" }} /></div>
      ) : (
        <div className="grid min-w-0 gap-3.5 lg:grid-cols-[260px_minmax(0,1fr)_300px] xl:grid-cols-[320px_minmax(0,1fr)_340px]">
          <ul aria-label="Uploads waiting" className="flex max-h-[70dvh] min-w-0 flex-col gap-1 overflow-y-auto rounded-[24px] bg-white p-2 shadow-card lg:max-h-[calc(100dvh-200px)]">
            {shown.length === 0 && <li className="p-4 text-sm text-text-2">Nothing in this tab.</li>}
            {shown.map((i) => (
              <li key={i.id}>
                <button type="button" onClick={() => setSelected(i.id)} aria-current={i.id === current?.id ? "true" : undefined}
                  className={cn("block w-full rounded-2xl border-[1.5px] p-3 text-left", i.id === current?.id ? "border-[#9EDC70] bg-[#F1FCE6]" : "border-transparent hover:bg-mist")}>
                  <p className="truncate font-semibold">{i.title}</p>
                  <p className="mt-0.5 text-xs text-text-2">{i.courseCode} · {i.uploader} · {timeAgo(i.createdAt)}</p>
                  <span className="mt-1.5 flex flex-wrap gap-1.5 empty:hidden">
                    {i.resubmitted && <span className="rounded-full bg-lavender px-2.5 py-1 text-xs font-bold text-lavender-fg">Resubmitted</span>}
                    {i.dupCount > 0 && <span className="rounded-full bg-peach px-2.5 py-1 text-xs font-bold text-peach-fg">{Math.round(i.dupBest * 100)}% match</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {current ? <Detail key={current.id} item={current} courses={courses} onDone={done} /> : <div className="rounded-[24px] bg-white p-6 text-sm text-text-2 shadow-card lg:col-span-2">Pick an upload from the list.</div>}
        </div>
      )}
    </div>
  );
}

function Detail({ item, courses, onDone }: { item: QueueItem; courses: Course[]; onDone: (id: string) => void }) {
  const [title, setTitle] = useState(item.title);
  const [courseId, setCourseId] = useState(item.courseId);
  const [type, setType] = useState(item.type);
  const [session, setSession] = useState(item.session);
  const [verified, setVerified] = useState(false);
  const [mode, setMode] = useState<Decision | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<{ field?: string; text: string } | null>(null);
  const [dups, setDups] = useState<Duplicate[] | null>(null);
  const [busy, start] = useTransition();
  const noteRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { let on = true; findDuplicates(item.id).then((d) => on && setDups(d)); return () => { on = false; }; }, [item.id]);
  useEffect(() => { if (mode && mode !== "approve") noteRef.current?.focus(); }, [mode]);

  const submit = useCallback((decision: Decision) => {
    if (busy) return;
    if (decision !== "approve" && !note.trim()) {
      setMode(decision);
      setError({ field: "note", text: decision === "reject" ? "Give a reason — the student will see it." : "Add a note saying what to correct." });
      noteRef.current?.focus();
      return;
    }
    setError(null);
    start(async () => {
      const r = await reviewMaterial({ id: item.id, decision, note, verified, title, courseId, materialType: type, academicSession: session });
      if (r.ok) {
        toast.success(decision === "approve" ? "Approved — now in the library" : decision === "reject" ? "Rejected — the student was notified" : "Correction requested — the student was notified");
        onDone(item.id);
      } else setError({ field: r.field, text: r.error });
    });
  }, [busy, note, verified, title, courseId, type, session, item.id, onDone]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape" && mode) { setMode(null); setError(null); return; }
      if (typing(e.target)) return;
      if (e.key === "a") submit("approve");
      if (e.key === "c") { e.preventDefault(); setMode("correction"); }
      if (e.key === "r") { e.preventDefault(); setMode("reject"); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [submit, mode]);

  return (
    <>
      <section aria-label="Preview" className="min-w-0 rounded-[24px] bg-[#D9E1E5] p-4">
        <p className="mb-3 truncate text-[13px] font-semibold">{item.fileName} · {(item.fileSize / 1048576).toFixed(1)} MB{item.pages ? ` · ${item.pages} pages` : ""}</p>
        <ViewerSection materialId={item.id} startPage={1} canDownload={false} courseHref="/admin/review" isPdf readOnly />
      </section>
      <section aria-label="Details" className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-col gap-2.5 rounded-[24px] bg-white p-4 shadow-card">
          <p className="font-semibold">Details <span className="text-xs font-normal text-text-2">· from {item.uploader}</span></p>
          <label className="text-[13px] font-semibold">Title
            <input value={title} onChange={(e) => setTitle(e.target.value)} className={cn(field, "mt-1 font-normal")} />
          </label>
          <label className="text-[13px] font-semibold">Course
            <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className={cn(field, "mt-1 font-normal")}>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.code} · {c.title}</option>)}
            </select>
          </label>
          <label className="text-[13px] font-semibold">Type
            <select value={type} onChange={(e) => setType(e.target.value as Enums<"material_type">)} className={cn(field, "mt-1 font-normal")}>
              {Constants.public.Enums.material_type.map((t) => <option key={t} value={t}>{MATERIAL_TYPE[t].label}</option>)}
            </select>
          </label>
          <label className="text-[13px] font-semibold">Session
            <input value={session} onChange={(e) => setSession(e.target.value)} placeholder="2025/2026" className={cn(field, "mt-1 font-normal")} />
          </label>
        </div>
        {dups && dups.length > 0 && (
          <div className="rounded-[24px] border border-[#F3E1BE] bg-[#FFF8EC] p-4">
            <p className="font-semibold">Possible duplicate</p>
            <ul className="mt-1.5 flex flex-col gap-1 text-sm">
              {dups.map((d) => <li key={d.id}><Link href={`/materials/${d.id}`} target="_blank" className="underline">{d.title}</Link> · {Math.round(d.similarity * 100)}% title match · {d.status}</li>)}
            </ul>
          </div>
        )}
        <label className="flex items-center gap-2.5 p-1 text-sm font-semibold">
          <input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} className="size-5 accent-ink" />Mark as verified
        </label>
        {mode && mode !== "approve" && (
          <div className="rounded-[24px] bg-white p-4 shadow-card">
            <label htmlFor="review-note" className="text-[13px] font-semibold">{mode === "reject" ? "Reason for rejecting (shown to the student)" : "What needs correcting? (shown to the student)"}</label>
            <textarea id="review-note" ref={noteRef} value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={1000}
              aria-invalid={error?.field === "note" || undefined} className={cn(field, "mt-1 h-auto py-2 font-normal", error?.field === "note" && "border-danger")} />
            <div className="mt-2 flex gap-2">
              <Button type="button" size="sm" variant={mode === "reject" ? "white" : "ink"} loading={busy} onClick={() => submit(mode)}>{mode === "reject" ? "Confirm reject" : "Send correction request"}</Button>
              <Button type="button" size="sm" variant="white" onClick={() => { setMode(null); setError(null); }}>Cancel</Button>
            </div>
          </div>
        )}
        {error && <p role="alert" className="text-sm font-semibold text-danger">{error.text}</p>}
        <div className="mt-auto flex flex-col gap-2">
          <Button type="button" size="md" loading={busy && mode === null} loadingLabel="Approving" className="h-[50px]" onClick={() => submit("approve")}>Approve <span className="text-xs opacity-60">A</span></Button>
          <div className="flex gap-2">
            <Button type="button" size="md" variant="white" className="flex-1" onClick={() => { setMode("correction"); setError(null); }}>Request fix <span className="text-xs opacity-50">C</span></Button>
            <Button type="button" size="md" variant="white" className="flex-1 !text-danger" onClick={() => { setMode("reject"); setError(null); }}>Reject <span className="text-xs opacity-50">R</span></Button>
          </div>
        </div>
      </section>
    </>
  );
}
