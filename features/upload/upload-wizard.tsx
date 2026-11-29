"use client";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  Alert02Icon, ArrowDown01Icon, ArrowLeft01Icon, ArrowUpRight01Icon, CheckmarkBadge01Icon, CloudUploadIcon, Delete02Icon, Pdf01Icon,
} from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { MATERIAL_TYPE } from "@/features/materials/labels";
import { cn } from "@/lib/utils";
import { checkDuplicates, createUploadUrl, discardUpload, submitMaterial, type DuplicateResult, type SubmitResult } from "./actions";
import { fileProblem, metadataSchema, UPLOAD_LIMITS_TEXT, type Metadata } from "./schemas";

type Course = { id: string; code: string; title: string; level: number; semester: string; department: string | null };
type FileState = { file: File; status: "uploading" | "uploaded" | "failed"; progress: number; key?: string; hash?: string; error?: string };
const STEPS = ["select file", "details", "duplicate check", "review", "submitted"];

async function sha256(file: File) {
  const buf = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const mb = (n: number) => `${(n / 1048576).toFixed(1)} MB`;

export function UploadWizard({ courses, presetCourse, staff }: { courses: Course[]; presetCourse?: string; staff?: boolean }) {
  const [step, setStep] = useState(1);
  const [f, setF] = useState<FileState | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [meta, setMeta] = useState<Partial<Metadata>>({ courseId: presetCourse, downloadAllowed: true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dupes, setDupes] = useState<DuplicateResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<{ msg: string; dupId?: string | null } | null>(null);
  const [doneId, setDoneId] = useState<string | null>(null);
  const xhr = useRef<XMLHttpRequest | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const course = useMemo(() => courses.find((c) => c.id === meta.courseId), [courses, meta.courseId]);

  async function choose(file: File | undefined) {
    if (!file) return;
    const problem = fileProblem(file);
    if (problem) { setFileError(problem); return; }
    setFileError(null);
    if (f?.key) discardUpload(f.key);
    xhr.current?.abort();
    const next: FileState = { file, status: "uploading", progress: 0 };
    setF(next);
    const [hash, link] = await Promise.all([sha256(file), createUploadUrl({ size: file.size, type: "application/pdf" })
      .catch(() => ({ ok: false as const, error: "You seem to be offline. Check your connection and try again." }))]);
    if (!link.ok) { setF({ ...next, status: "failed", error: link.error }); return; }
    const req = new XMLHttpRequest();
    xhr.current = req;
    req.upload.onprogress = (e) => e.lengthComputable && setF((s) => (s && s.file === file ? { ...s, progress: Math.round((e.loaded / e.total) * 100) } : s));
    req.onload = () => setF((s) => (s && s.file === file ? (req.status < 300 ? { ...s, status: "uploaded", progress: 100, key: link.key, hash } : { ...s, status: "failed", error: "The upload failed. Try again." }) : s));
    req.onerror = () => setF((s) => (s && s.file === file ? { ...s, status: "failed", error: "The upload failed — check your connection and try again." } : s));
    req.open("PUT", link.url);
    req.setRequestHeader("Content-Type", "application/pdf");
    req.send(file);
  }
  function remove() {
    xhr.current?.abort();
    if (f?.key) discardUpload(f.key);
    setF(null);
    if (input.current) input.current.value = "";
  }

  function validateMeta() {
    const r = metadataSchema.safeParse(meta);
    if (r.success) { setErrors({}); return r.data; }
    const e: Record<string, string> = {};
    for (const i of r.error.issues) e[String(i.path[0])] ??= i.message;
    setErrors(e);
    document.getElementById(Object.keys(e)[0])?.focus();
    return null;
  }
  async function toDuplicates() {
    const m = validateMeta(); if (!m || !f?.hash) return;
    setBusy(true);
    const r = await checkDuplicates({ hash: f.hash, courseId: m.courseId, materialType: m.materialType, title: m.title })
      .catch(() => ({ error: "You seem to be offline. Check your connection and try again." }));
    setBusy(false);
    if ("error" in r) { setSubmitError({ msg: r.error }); return; }
    setSubmitError(null); setDupes(r); setStep(3);
  }
  async function submit() {
    const m = validateMeta(); if (!m || !f?.key) return;
    setBusy(true); setSubmitError(null);
    const r = await submitMaterial({ key: f.key, fileName: f.file.name, meta: m })
      .catch((): SubmitResult => ({ ok: false, error: "You seem to be offline. Your details are kept — check your connection and try again." }));
    setBusy(false);
    if (r.ok) { setDoneId(r.id); setStep(5); xhr.current = null; }
    else setSubmitError({ msg: r.error, dupId: r.duplicateId });
  }

  const set = <K extends keyof Metadata>(k: K, v: Metadata[K]) => { setMeta((s) => ({ ...s, [k]: v })); setErrors((e) => ({ ...e, [k]: "" })); };
  const t = meta.materialType ? MATERIAL_TYPE[meta.materialType] : null;

  return (
    <>
      <div className="flex items-center gap-3">
        {step > 1 && step < 5 ? (
          <button type="button" onClick={() => setStep(step === 4 && dupes && !dupes.exact && dupes.similar.length === 0 ? 2 : step - 1)} aria-label="Previous step" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white shadow-card"><Icon icon={ArrowLeft01Icon} /></button>
        ) : (
          <Link href={staff ? "/admin/library" : "/library"} aria-label="Cancel upload" onClick={() => { xhr.current?.abort(); if (f?.key && step < 5) discardUpload(f.key); }} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white shadow-card"><Icon icon={ArrowLeft01Icon} /></Link>
        )}
        <h1 className="text-xl font-semibold">Upload a material</h1>
      </div>
      <div aria-hidden="true" className="mt-5 flex gap-1.5">
        {STEPS.map((_, i) => <span key={i} className="h-[5px] flex-1 overflow-hidden rounded-[5px] bg-track">{i < step && <span className={cn("block h-full rounded-[5px] bg-ink", i === step - 1 && "bar-fill")} />}</span>)}
      </div>
      <p className="mt-2 text-[13px] font-semibold text-text-2">Step {step} of 5 · {STEPS[step - 1]}</p>

      {f && step < 5 && (
        <div className="mt-4 flex items-center gap-3 rounded-[20px] bg-white p-3.5 shadow-card">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-danger-soft text-danger"><Icon icon={Pdf01Icon} /></span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{f.file.name}</p>
            <p className={cn("text-xs", f.status === "failed" ? "text-danger" : "text-text-2")} aria-live="polite">
              {mb(f.file.size)} · {f.status === "uploading" ? `uploading ${f.progress}%` : f.status === "uploaded" ? "uploaded" : f.error}
            </p>
            {f.status === "uploading" && (
              <div role="progressbar" aria-label="Upload progress" aria-valuenow={f.progress} aria-valuemin={0} aria-valuemax={100} className="mt-1.5 h-1.5 overflow-hidden rounded-md bg-mist">
                <div className="h-1.5 origin-left rounded-md bg-lime transition-transform duration-[var(--dur-fast)] ease-[var(--ease-out)]" style={{ transform: `scaleX(${f.progress / 100})` }} />
              </div>
            )}
          </div>
          {step === 1 && (
            <button type="button" onClick={remove} aria-label={f.status === "uploading" ? "Cancel upload" : "Remove file"} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-2"><Icon icon={Delete02Icon} size={18} /></button>
          )}
        </div>
      )}

      {step === 1 && (
        <>
          <label htmlFor="file" className="mt-4 flex cursor-pointer flex-col items-center rounded-[24px] border-2 border-dashed border-sage-1 bg-white/60 px-6 py-9 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-lime"><Icon icon={CloudUploadIcon} size={26} /></span>
            <span className="mt-3 font-semibold">{f ? "Replace file" : "Choose a file"}</span>
            <span className="mt-1 text-sm text-text-2">{UPLOAD_LIMITS_TEXT}</span>
            <input ref={input} id="file" type="file" accept="application/pdf,.pdf" className="sr-only" onChange={(e) => choose(e.target.files?.[0])} />
          </label>
          {fileError && <p role="alert" className="banner-in mt-3 rounded-2xl bg-danger-soft px-3.5 py-3 text-sm text-[#8E2F2B]">{fileError}</p>}
          {f?.status === "failed" && <Button type="button" variant="white" size="md" className="mt-3 w-full" onClick={() => choose(f.file)}>Retry upload</Button>}
          <Button type="button" className="mt-5 w-full" disabled={f?.status !== "uploaded"} onClick={() => setStep(2)}>Continue</Button>
        </>
      )}

      {step === 2 && (
        <div className="mt-4 flex flex-col gap-3.5">
          <Field id="title" label="Title" error={errors.title}>
            <input id="title" value={meta.title ?? ""} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Lecture 5: Aromatic compounds" className="h-full w-full bg-transparent px-4 text-base outline-none" />
          </Field>
          <Field id="courseId" label="Course" error={errors.courseId} select>
            <select id="courseId" value={meta.courseId ?? ""} onChange={(e) => set("courseId", e.target.value)} className="h-full w-full appearance-none bg-transparent pl-4 pr-9 text-base outline-none">
              <option value="" disabled>Select the course</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.code} · {c.title}</option>)}
            </select>
          </Field>
          {course && (
            <p className="-mt-1.5 ml-1 text-[13px] text-text-2">{[course.department, `${course.level} level`, `${course.semester} semester`].filter(Boolean).join(" · ")} <span className="sr-only">(filled from the course)</span></p>
          )}
          <Field id="materialType" label="Material type" error={errors.materialType} select>
            <select id="materialType" value={meta.materialType ?? ""} onChange={(e) => set("materialType", e.target.value as Metadata["materialType"])} className="h-full w-full appearance-none bg-transparent pl-4 pr-9 text-base outline-none">
              <option value="" disabled>Select the type</option>
              {Object.entries(MATERIAL_TYPE).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </Field>
          <Field id="academicSession" label="Academic session (optional)" error={errors.academicSession}>
            <input id="academicSession" value={meta.academicSession ?? ""} onChange={(e) => set("academicSession", e.target.value)} placeholder="2025/2026" inputMode="numeric" className="h-full w-full bg-transparent px-4 text-base outline-none" />
          </Field>
          <div>
            <label htmlFor="description" className="mb-1.5 ml-1 block text-[13px] font-semibold">Description (optional)</label>
            <textarea id="description" rows={3} maxLength={1000} value={meta.description ?? ""} onChange={(e) => set("description", e.target.value)}
              className="field-glow w-full rounded-[18px] border-[1.5px] border-white bg-white p-3.5 text-base shadow-field outline-none" />
            {errors.description && <p className="msg-in ml-1 mt-1.5 text-[13px] text-danger">{errors.description}</p>}
          </div>
          <div className="flex items-center justify-between rounded-[18px] bg-white px-4 py-3 shadow-field">
            <span><span className="block text-sm font-semibold">Allow downloads</span><span className="block text-xs text-text-2">Students can save a copy</span></span>
            <Toggle label="Allow downloads" checked={meta.downloadAllowed ?? true} onChange={(v) => set("downloadAllowed", v)} />
          </div>
          {submitError && <p role="alert" className="banner-in rounded-2xl bg-danger-soft px-3.5 py-3 text-sm text-[#8E2F2B]">{submitError.msg}</p>}
          <Button type="button" className="mt-1" loading={busy} loadingLabel="Checking" onClick={toDuplicates}>Check for duplicates</Button>
        </div>
      )}

      {step === 3 && dupes && (
        <div className="mt-4">
          {dupes.exact ? (
            <div role="alert" className="banner-in rounded-[22px] border border-[#F6CFCD] bg-danger-soft p-4">
              <p className="flex items-center gap-2 font-semibold text-[#8E2F2B]"><Icon icon={Alert02Icon} size={18} />This material already exists in the library.</p>
              {dupes.exact.visible && dupes.exact.id ? (
                <Link href={`/materials/${dupes.exact.id}`} className="mt-3 flex items-center gap-3 rounded-[18px] bg-white p-3"><span className="flex-1 font-semibold">{dupes.exact.title}</span><Icon icon={ArrowUpRight01Icon} size={16} /></Link>
              ) : (
                <p className="mt-1 text-sm text-[#8E2F2B]">The same file was already submitted and is waiting for review.</p>
              )}
              <Button type="button" variant="white" size="md" className="mt-3 w-full" onClick={() => { remove(); setStep(1); }}>Choose a different file</Button>
            </div>
          ) : dupes.similar.length > 0 ? (
            <>
              <div className="banner-in rounded-[22px] bg-[#FFF4E0] p-4">
                <p className="font-semibold text-[#8A5E10]">We found a similar material</p>
                <p className="text-sm text-[#8A5E10]">Please check whether it is already available before uploading.</p>
                <ul className="mt-3 flex flex-col gap-2">
                  {dupes.similar.map((s) => (
                    <li key={s.id}><Link href={`/materials/${s.id}`} target="_blank" className="flex items-center gap-3 rounded-[18px] bg-white p-3">
                      <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{s.title}</span><span className="block text-xs text-text-2">{course?.code} · {s.similarity}% match{s.status !== "approved" ? " · your pending upload" : ""}</span></span>
                      <Icon icon={ArrowUpRight01Icon} size={16} />
                    </Link></li>
                  ))}
                </ul>
              </div>
              <Button type="button" className="mt-4 w-full" onClick={() => setStep(4)}>It’s a different version, continue</Button>
              <Link href={`/materials/${dupes.similar[0].id}`} onClick={() => f?.key && discardUpload(f.key)} className="mt-2 flex h-14 items-center justify-center rounded-full bg-white font-semibold shadow-card">Use the existing one</Link>
            </>
          ) : (
            <>
              <p className="flex items-center gap-2 rounded-[22px] bg-lime-soft p-4 font-semibold text-success"><Icon icon={CheckmarkBadge01Icon} className="draw" />No duplicates found.</p>
              <Button type="button" className="mt-4 w-full" onClick={() => setStep(4)}>Continue</Button>
            </>
          )}
        </div>
      )}

      {step === 4 && (
        <div className="mt-4">
          <h2 className="mb-2.5 text-base font-semibold">Check your details</h2>
          <dl className="rounded-[22px] bg-white px-4 py-1 text-sm shadow-card">
            {[
              ["Title", meta.title], ["Course", course ? `${course.code} · ${course.title}` : ""], ["Type", t?.label],
              ["Level · semester", course ? `${course.level} · ${course.semester}` : ""], ["Session", meta.academicSession || "—"],
              ["Downloads", meta.downloadAllowed ? "Allowed" : "Not allowed"],
            ].map(([k, v], i, a) => (
              <div key={k} className={cn("flex justify-between gap-4 py-2.5", i < a.length - 1 && "border-b border-[#EDF1F3]")}><dt className="text-text-2">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
            ))}
          </dl>
          {meta.description && <p className="mt-2 rounded-[18px] bg-white p-3.5 text-sm text-text-3 shadow-card">{meta.description}</p>}
          <p className="mt-3 text-[13px] text-text-2">A moderator reviews every upload before other students can see it.</p>
          {submitError && (
            <div role="alert" className="banner-in mt-3 rounded-2xl bg-danger-soft px-3.5 py-3 text-sm text-[#8E2F2B]">
              {submitError.msg} {submitError.dupId && <Link href={`/materials/${submitError.dupId}`} className="font-semibold underline">Open it</Link>}
            </div>
          )}
          <div className="mt-4 flex gap-2">
            <Button type="button" variant="white" size="lg" className="flex-1" onClick={() => setStep(2)} disabled={busy}>Edit</Button>
            <Button type="button" className="flex-[2]" loading={busy} loadingLabel="Submitting" onClick={submit}>{submitError ? "Try again" : "Submit for review"}</Button>
          </div>
        </div>
      )}

      {step === 5 && (
        <div role="status" className="mt-8 flex flex-col items-center rounded-[28px] bg-white px-6 py-8 text-center shadow-card">
          <span className="flex size-24 items-center justify-center rounded-full bg-lime-soft text-success"><Icon icon={CheckmarkBadge01Icon} size={42} className="draw" /></span>
          <h2 className="mt-5 text-[28px] font-medium leading-tight tracking-[-0.03em]">{staff ? "Published" : "Submitted for review"}</h2>
          <p className="mt-2 max-w-[290px] text-text-3">{staff ? "Staff uploads skip review — it is live in the library now." : "Thanks for sharing. A moderator will check it — you’ll see the status in My Uploads."}</p>
          <Link href={staff ? "/admin/library" : "/my-uploads"} className="mt-6 flex h-14 w-full items-center justify-center rounded-full bg-ink font-semibold text-white">{staff ? "Back to library management" : "Go to My Uploads"}</Link>
          <button type="button" onClick={() => { setStep(1); setF(null); setDupes(null); setMeta({ downloadAllowed: true }); setDoneId(null); }} className="mt-2 min-h-11 font-semibold underline">Upload another</button>
          {doneId && <Link href={`/materials/${doneId}`} className="min-h-11 content-center text-sm text-text-2 underline">Preview your upload</Link>}
        </div>
      )}
    </>
  );
}

function Field({ id, label, error, children, select }: { id: string; label: string; error?: string; children: React.ReactNode; select?: boolean }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 ml-1 block text-[13px] font-semibold">{label}</label>
      <div className={cn("field-glow relative flex h-[54px] items-center rounded-[18px] border-[1.5px] bg-white shadow-field", error ? "border-[#E5584F]" : "border-white")}>
        {children}
        {select && <Icon icon={ArrowDown01Icon} size={16} className="pointer-events-none absolute right-4" />}
      </div>
      {error && <p className="msg-in ml-1 mt-1.5 text-[13px] text-danger">{error}</p>}
    </div>
  );
}
