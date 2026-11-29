"use client";
import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Toggle } from "@/components/ui/toggle";
import { LibraryIcon } from "@hugeicons/core-free-icons";
import { MATERIAL_TYPE } from "@/features/materials/labels";
import { createUploadUrl, discardUpload } from "@/features/upload/actions";
import { fileProblem } from "@/features/upload/schemas";
import { deleteMaterial, replaceMaterialFile, setMaterialFlag, updateMaterialMeta, type LibResult } from "./library-actions";
import { PAGE_SIZE } from "./library-schema";

export type LibRow = {
  id: string; title: string; description: string; courseId: string; courseCode: string; materialType: keyof typeof MATERIAL_TYPE; session: string;
  status: string; verified: boolean; download: boolean; fileName: string; sizeMb: number; createdAt: string; deleted: boolean;
};
type Filters = { q: string; course: string; type: string; status: string; verified: string };

const field = "h-11 w-full rounded-[14px] border-[1.5px] border-white bg-white px-3 text-sm shadow-card outline-none focus:border-lime";
const btn = "min-h-11 rounded-full bg-mist px-4 text-sm font-semibold";
const STATUS: Record<string, string> = { approved: "Approved", pending: "Pending", needs_correction: "Needs correction", rejected: "Rejected" };

export function LibraryAdmin({ rows, total, page, courses, filters, isAdmin }: {
  rows: LibRow[]; total: number; page: number; courses: { id: string; code: string; title: string }[]; filters: Filters; isAdmin: boolean;
}) {
  const router = useRouter();
  const path = usePathname();
  const [navigating, startNav] = useTransition();
  const [q, setQ] = useState(filters.q);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function go(next: Partial<Filters> & { page?: number }) {
    const m = { ...filters, ...next };
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(m)) if (v) sp.set(k, String(v));
    if (next.page && next.page > 1) sp.set("page", String(next.page)); else sp.delete("page");
    startNav(() => router.push(`${path}${sp.size ? `?${sp}` : ""}`));
  }
  const filtered = Object.values(filters).some(Boolean);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[34px] font-medium tracking-[-0.035em]">Library</h1>
          <p className="text-text-2" aria-live="polite">{total} material{total === 1 ? "" : "s"}{filtered ? " match" : ""}</p>
        </div>
        <Link href="/admin/library/upload" className="inline-flex h-12 items-center rounded-full btn-lime px-6 font-semibold text-ink">Upload as staff</Link>
      </div>

      <form role="search" onSubmit={(e) => { e.preventDefault(); go({ q: q.trim(), page: 1 }); }} className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
        <input aria-label="Search by title" placeholder="Search by title" value={q} onChange={(e) => setQ(e.target.value)} className={`${field} lg:col-span-2`} />
        <select aria-label="Course" value={filters.course} onChange={(e) => go({ course: e.target.value, page: 1 })} className={field}>
          <option value="">All courses</option>{courses.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}
        </select>
        <select aria-label="Type" value={filters.type} onChange={(e) => go({ type: e.target.value, page: 1 })} className={field}>
          <option value="">All types</option>{Object.entries(MATERIAL_TYPE).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select aria-label="Status" value={filters.status} onChange={(e) => go({ status: e.target.value, page: 1 })} className={field}>
          <option value="">All active</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}<option value="deleted">Deleted</option>
        </select>
        <select aria-label="Verified" value={filters.verified} onChange={(e) => go({ verified: e.target.value, page: 1 })} className={field}>
          <option value="">Verified: any</option><option value="yes">Verified</option><option value="no">Not verified</option>
        </select>
        <Button type="submit" size="sm" variant="ink" className="sm:col-span-2 lg:col-span-6 lg:w-fit">Search</Button>
      </form>

      <div className={`mt-5 space-y-3 transition-opacity ${navigating ? "opacity-60" : ""}`} aria-busy={navigating}>
        {rows.length === 0 ? (
          <EmptyState icon={LibraryIcon} title={filtered ? "No materials match" : "No materials yet"} description={filtered ? "Try clearing a filter or searching a different title." : "Upload the first material as staff."}
            action={filtered ? { label: "Clear filters", href: path } : { label: "Upload as staff", href: "/admin/library/upload" }} />
        ) : rows.map((r) => <Row key={r.id} r={r} courses={courses} isAdmin={isAdmin} />)}
      </div>

      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-5 flex items-center justify-between gap-3">
          <button type="button" disabled={page <= 1} onClick={() => go({ page: page - 1 })} className={`${btn} disabled:opacity-40`}>Previous</button>
          <span className="text-sm text-text-2">Page {page} of {pages}</span>
          <button type="button" disabled={page >= pages} onClick={() => go({ page: page + 1 })} className={`${btn} disabled:opacity-40`}>Next</button>
        </nav>
      )}
    </>
  );
}

function Row({ r, courses, isAdmin }: { r: LibRow; courses: { id: string; code: string }[]; isAdmin: boolean }) {
  const router = useRouter();
  const [panel, setPanel] = useState<"edit" | "delete" | null>(null);
  const [busy, setBusy] = useState(false);
  const [verified, setVerified] = useState(r.verified);
  const [download, setDownload] = useState(r.download);
  const [form, setForm] = useState({ title: r.title, courseId: r.courseId, materialType: r.materialType as string, academicSession: r.session, description: r.description });
  const [err, setErr] = useState<{ field?: string; error: string } | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const file = useRef<HTMLInputElement>(null);

  async function run(fn: () => Promise<LibResult>, ok: string): Promise<boolean> {
    setBusy(true);
    const res = await fn().catch((): LibResult => ({ ok: false, error: "You seem to be offline. Try again." }));
    setBusy(false);
    if (res.ok) { toast.success(ok); router.refresh(); return true; }
    setErr(res); toast.error(res.error); return false;
  }
  async function flag(f: "is_verified" | "download_allowed", v: boolean) {
    const set = f === "is_verified" ? setVerified : setDownload;
    set(v); setErr(null);
    const ok = await run(() => setMaterialFlag({ id: r.id, flag: f, value: v }), f === "is_verified" ? (v ? "Marked verified" : "Verification removed") : (v ? "Downloads allowed" : "Downloads off"));
    if (!ok) set(!v);
  }
  async function replace(picked: File | undefined) {
    if (!picked) return;
    const problem = fileProblem(picked);
    if (problem) { setErr({ error: problem }); toast.error(problem); return; }
    setErr(null); setProgress(0);
    const link = await createUploadUrl({ size: picked.size, type: "application/pdf" }).catch(() => ({ ok: false as const, error: "You seem to be offline. Try again." }));
    if (!link.ok) { setProgress(null); setErr({ error: link.error }); return; }
    const sent = await new Promise<boolean>((resolve) => {
      const x = new XMLHttpRequest();
      x.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
      x.onload = () => resolve(x.status < 300); x.onerror = () => resolve(false);
      x.open("PUT", link.url); x.setRequestHeader("Content-Type", "application/pdf"); x.send(picked);
    });
    setProgress(null);
    if (!sent) { setErr({ error: "The upload failed. Try again." }); return; }
    const ok = await run(() => replaceMaterialFile({ id: r.id, key: link.key, fileName: picked.name }), "File replaced");
    if (!ok) discardUpload(link.key);
    if (file.current) file.current.value = "";
  }
  const t = MATERIAL_TYPE[r.materialType];

  return (
    <article data-testid="lib-row" data-title={r.title} className="rounded-[24px] bg-white p-4 shadow-card">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1 basis-56">
          <p className="break-words font-semibold">{r.title}</p>
          <p className="text-[13px] text-text-2">{r.courseCode} · {t.label}{r.session && ` · ${r.session}`} · {r.sizeMb} MB</p>
        </div>
        <span className="rounded-full bg-mist px-3 py-1 text-xs font-bold">{r.deleted ? "Deleted" : STATUS[r.status] ?? r.status}</span>
      </div>
      {!r.deleted && (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
            <label className="flex items-center gap-2 text-sm font-medium">Verified <Toggle label={`Verified: ${r.title}`} checked={verified} disabled={busy} onChange={(v) => flag("is_verified", v)} /></label>
            <label className="flex items-center gap-2 text-sm font-medium">Download allowed <Toggle label={`Download allowed: ${r.title}`} checked={download} disabled={busy} onChange={(v) => flag("download_allowed", v)} /></label>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={btn} onClick={() => { setPanel(panel === "edit" ? null : "edit"); setErr(null); }}>Edit</button>
            <button type="button" className={btn} disabled={busy || progress !== null} onClick={() => file.current?.click()}>{progress !== null ? `Uploading ${progress}%` : "Replace file"}</button>
            <input ref={file} type="file" accept="application/pdf,.pdf" hidden aria-label={`Replacement PDF for ${r.title}`} onChange={(e) => replace(e.target.files?.[0])} />
            <Link href={`/materials/${r.id}`} className={`${btn} inline-flex items-center`}>Open</Link>
            {isAdmin && <button type="button" className={`${btn} text-danger`} onClick={() => { setPanel(panel === "delete" ? null : "delete"); setErr(null); }}>Delete</button>}
          </div>
        </>
      )}
      {err && !panel && <p role="alert" className="mt-2 text-sm text-danger">{err.error}</p>}

      {panel === "edit" && (
        <form className="mt-4 grid gap-3 border-t border-[#EDF1F3] pt-4 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); setErr(null); if (await run(() => updateMaterialMeta({ id: r.id, ...form }), "Saved")) setPanel(null); }}>
          <label className="text-[13px] font-semibold sm:col-span-2">Title<input className={`${field} mt-1`} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} aria-invalid={err?.field === "title"} /></label>
          <label className="text-[13px] font-semibold">Course<select className={`${field} mt-1`} value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>{courses.map((c) => <option key={c.id} value={c.id}>{c.code}</option>)}</select></label>
          <label className="text-[13px] font-semibold">Type<select className={`${field} mt-1`} value={form.materialType} onChange={(e) => setForm({ ...form, materialType: e.target.value })}>{Object.entries(MATERIAL_TYPE).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></label>
          <label className="text-[13px] font-semibold">Session<input className={`${field} mt-1`} placeholder="2025/2026" value={form.academicSession} onChange={(e) => setForm({ ...form, academicSession: e.target.value })} /></label>
          <label className="text-[13px] font-semibold sm:col-span-2">Description<textarea className={`${field} mt-1 h-24 py-2`} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          {err && <p role="alert" className="text-sm text-danger sm:col-span-2">{err.error}</p>}
          <div className="flex gap-2 sm:col-span-2"><Button type="submit" size="sm" variant="ink" loading={busy}>Save changes</Button><button type="button" className={btn} onClick={() => setPanel(null)}>Cancel</button></div>
        </form>
      )}
      {panel === "delete" && (
        <div className="mt-4 rounded-2xl bg-danger-soft p-4" role="alertdialog" aria-label="Confirm delete">
          <p className="text-sm font-semibold">Delete “{r.title}”?</p>
          <p className="mt-1 text-sm text-text-2">It disappears for students straight away. The file is kept and the deletion is logged.</p>
          {err && <p role="alert" className="mt-2 text-sm text-danger">{err.error}</p>}
          <div className="mt-3 flex gap-2">
            <Button size="sm" variant="ink" loading={busy} onClick={async () => { setErr(null); await run(() => deleteMaterial(r.id), "Material deleted"); }}>Yes, delete</Button>
            <button type="button" className={btn} onClick={() => setPanel(null)}>Keep it</button>
          </div>
        </div>
      )}
    </article>
  );
}
