"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { resolveReport } from "./insights-actions";

export type ReportRow = {
  kind: "material" | "feedback"; id: string; materialId: string | null; materialTitle: string | null; reporter: string;
  reason: string; details: string | null; resolved: boolean; note: string | null; createdAt: string;
};

const LABEL: Record<string, string> = { incorrect_material: "Incorrect material", broken_document: "Broken document", ai_response: "AI response" };

export function ReportsList({ rows }: { rows: ReportRow[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [openId, setOpenId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");

  const submit = (r: ReportRow) => {
    if (pending) return;
    setErr("");
    start(async () => {
      const res = await resolveReport({ kind: r.kind, id: r.id, note });
      if (res.ok) { toast.success("Resolved. The reporter has been notified."); setOpenId(null); setNote(""); router.refresh(); }
      else setErr(res.error);
    });
  };

  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.kind + r.id} data-report={r.id} className="rounded-[24px] bg-white p-5 shadow-card">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="rounded-full bg-mist px-2.5 py-1">{r.kind === "material" ? "Material report" : "Feedback"}</span>
            <span className={`rounded-full px-2.5 py-1 ${r.resolved ? "bg-lime-soft text-success" : "bg-[#FFF1D6] text-[#8A5A00]"}`}>{r.resolved ? "Resolved" : "Open"}</span>
            <span className="font-medium text-text-2">{r.reporter} · {new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
          </div>
          <p className="mt-2 font-semibold">{r.kind === "feedback" ? LABEL[r.reason] ?? r.reason : r.reason}</p>
          {r.details && <p className="mt-1 whitespace-pre-wrap text-sm text-text-2">{r.details}</p>}
          {r.materialId && <p className="mt-1 text-sm">Material: <Link href={`/materials/${r.materialId}`} className="font-semibold underline-offset-2 hover:underline">{r.materialTitle ?? "Open material"}</Link></p>}
          {r.resolved && r.note && <p className="mt-2 rounded-2xl bg-[#F4F7F8] p-3 text-sm"><span className="font-semibold">Resolution note:</span> {r.note}</p>}
          {!r.resolved && (openId === r.id ? (
            <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); submit(r); }}>
              <label className="block text-sm font-semibold" htmlFor={`n-${r.id}`}>Note to the reporter</label>
              <textarea id={`n-${r.id}`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3} className="w-full rounded-[14px] border-[1.5px] border-[#E2E8EB] p-3 text-sm outline-none focus:border-lime" />
              {err && <p role="alert" className="text-sm font-semibold text-[#B42318]">{err}</p>}
              <div className="flex gap-2">
                <Button type="submit" variant="ink" size="md" loading={pending} loadingLabel="Resolving">Resolve and notify</Button>
                <Button type="button" variant="white" size="md" onClick={() => { setOpenId(null); setErr(""); }}>Cancel</Button>
              </div>
            </form>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => { setOpenId(r.id); setNote(""); setErr(""); }} className="min-h-11 rounded-full bg-ink px-5 text-sm font-semibold text-white">Mark resolved</button>
              {r.materialId && <Link href={`/materials/${r.materialId}`} className="inline-flex min-h-11 items-center rounded-full bg-mist px-5 text-sm font-semibold">Open material</Link>}
            </div>
          ))}
        </li>
      ))}
    </ul>
  );
}
