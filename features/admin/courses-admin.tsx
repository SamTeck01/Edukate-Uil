"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { BookOpen02Icon } from "@hugeicons/core-free-icons";
import { archiveCourse, archiveDepartment, commitImport, previewImport, saveCourse, saveDepartment, setExam, type PreviewRow, type Result } from "./courses-actions";
import { normCode } from "./courses-schema";

type Dept = { id: string; name: string; archived: boolean };
type Course = { id: string; code: string; title: string; departmentId: string; level: number; semester: "first" | "second"; archived: boolean; materials: number; exam: string };

const field = "h-11 w-full rounded-[14px] border-[1.5px] border-white bg-white px-3 text-sm shadow-card outline-none focus:border-lime";
const card = "rounded-[24px] bg-white p-5 shadow-card";
const link = "min-h-11 px-2 text-sm font-semibold underline-offset-2 hover:underline";

export function CoursesAdmin({ departments, courses }: { departments: Dept[]; courses: Course[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [q, setQ] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const blank = { id: "", code: "", title: "", departmentId: "", level: "100", semester: "first" };
  const [form, setForm] = useState(blank);
  const [formErr, setFormErr] = useState<{ field?: string; error: string } | null>(null);
  const [dept, setDept] = useState({ id: "", name: "" });
  const [deptErr, setDeptErr] = useState("");
  const [exams, setExams] = useState<Record<string, string>>(() => Object.fromEntries(courses.map((c) => [c.id, c.exam])));
  const [csv, setCsv] = useState("");
  const [preview, setPreview] = useState<PreviewRow[] | null>(null);
  const [importErr, setImportErr] = useState("");
  const [report, setReport] = useState<{ saved: number; rejected: PreviewRow[] } | null>(null);

  const deptName = (id: string) => departments.find((d) => d.id === id)?.name ?? "—";
  const term = q.trim().toLowerCase();
  const shown = courses.filter((c) => (showArchived || !c.archived) && (!term || c.code.toLowerCase().includes(term) || normCode(c.code).toLowerCase().includes(term.replace(/\s+/g, "")) || c.title.toLowerCase().includes(term)));
  const run = (p: Promise<Result>, ok: string, onOk?: () => void, onErr?: (e: { error: string; field?: string }) => void) =>
    start(async () => { const r = await p; if (r.ok) { toast.success(ok); onOk?.(); router.refresh(); } else if (onErr) onErr(r); else toast.error(r.error); });

  const submitCourse = (e: React.FormEvent) => {
    e.preventDefault(); setFormErr(null);
    run(saveCourse({ ...form, id: form.id || undefined }), form.id ? "Course updated" : "Course added", () => setForm(blank), (r) => setFormErr(r));
  };
  const submitDept = (e: React.FormEvent) => {
    e.preventDefault(); setDeptErr("");
    run(saveDepartment({ id: dept.id || undefined, name: dept.name }), dept.id ? "Department updated" : "Department added", () => setDept({ id: "", name: "" }), (r) => setDeptErr(r.error));
  };
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 400_000) { setImportErr("That file is too large (max 400 KB)."); return; }
    if (!/\.csv$/i.test(f.name) && f.type !== "text/csv") { setImportErr("Choose a .csv file. (XLSX isn’t supported — export it as CSV first.)"); return; }
    setCsv(await f.text()); setPreview(null); setReport(null); setImportErr("");
  };
  const doPreview = () => start(async () => {
    setReport(null); setImportErr("");
    const r = await previewImport(csv);
    if (r.ok) setPreview(r.rows); else { setPreview(null); setImportErr(r.error); }
  });
  const doImport = () => start(async () => {
    const r = await commitImport(csv);
    if (r.ok) { toast.success(`${r.saved} course${r.saved === 1 ? "" : "s"} imported`); setReport({ saved: r.saved, rejected: r.rejected }); setPreview(null); setCsv(""); router.refresh(); }
    else setImportErr(r.error);
  });
  const bad = preview?.filter((r) => r.errors.length).length ?? 0;
  const good = (preview?.length ?? 0) - bad;

  return (
    <>
      <h1 className="text-[34px] font-medium tracking-[-0.035em]">Courses</h1>
      <p className="mb-6 text-text-2">A-04 · Departments, courses, bulk import and exam timetable</p>
      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-5">
          <section className={card} aria-label="Courses">
            <div className="flex flex-wrap items-center gap-3">
              <input aria-label="Search courses" className={`${field} max-w-xs`} placeholder="Search code or title" value={q} onChange={(e) => setQ(e.target.value)} />
              <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} /> Show archived</label>
            </div>
            {shown.length === 0 ? (
              <div className="mt-4"><EmptyState icon={BookOpen02Icon} title={courses.length ? "No courses match" : "No courses yet"} description={courses.length ? "Try a different search." : "Add a course or import a CSV."} /></div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead className="text-xs text-grey-text"><tr><th className="py-2">Code</th><th>Title</th><th>Level</th><th>Sem</th><th>Materials</th><th>Exam (Lagos)</th><th /></tr></thead>
                  <tbody>
                    {shown.map((c) => (
                      <tr key={c.id} data-testid={`course-${normCode(c.code)}`} className={`border-t border-mist ${c.archived ? "opacity-60" : ""}`}>
                        <td className="py-2 font-semibold">{c.code}{c.archived && <span className="ml-2 rounded-full bg-mist px-2 py-0.5 text-xs font-normal">Archived</span>}</td>
                        <td>{c.title}<div className="text-xs text-grey-text">{deptName(c.departmentId)}</div></td>
                        <td>{c.level}</td><td className="capitalize">{c.semester}</td><td>{c.materials}</td>
                        <td>
                          <div className="flex items-center gap-1">
                            <input type="datetime-local" aria-label={`Exam date for ${c.code}`} className="h-10 rounded-[12px] border border-mist px-2 text-xs" value={exams[c.id] ?? ""} onChange={(e) => setExams((s) => ({ ...s, [c.id]: e.target.value }))} />
                            <button type="button" className={link} disabled={pending || (exams[c.id] ?? "") === c.exam} onClick={() => run(setExam(c.id, exams[c.id] ?? ""), exams[c.id] ? "Exam date saved" : "Exam date cleared")}>Save</button>
                          </div>
                        </td>
                        <td className="whitespace-nowrap text-right">
                          <button type="button" className={link} onClick={() => { setForm({ id: c.id, code: c.code, title: c.title, departmentId: c.departmentId, level: String(c.level), semester: c.semester }); setFormErr(null); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button>
                          <button type="button" className={link} disabled={pending} onClick={() => run(archiveCourse(c.id, !c.archived), c.archived ? "Course restored" : "Course archived")}>{c.archived ? "Restore" : "Archive"}</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className={card} aria-label="Bulk import">
            <h2 className="text-lg font-semibold">Bulk import (CSV)</h2>
            <p className="mt-1 text-sm text-text-2">Columns: <code>code,title,department,level,semester</code>. Department must match an existing department name. Only valid rows are saved.</p>
            <input type="file" accept=".csv,text/csv" aria-label="CSV file" className="mt-3 block text-sm" onChange={(e) => onFile(e.target.files?.[0])} />
            <textarea aria-label="CSV text" className="mt-3 h-28 w-full rounded-[14px] border-[1.5px] border-mist p-3 font-mono text-xs outline-none focus:border-lime" placeholder={"code,title,department,level,semester\nCHM 105,Intro Chemistry,Chemistry,100,first"} value={csv} onChange={(e) => { setCsv(e.target.value); setPreview(null); setReport(null); setImportErr(""); }} />
            {importErr && <p role="alert" className="mt-2 text-sm text-danger">{importErr}</p>}
            <div className="mt-3"><Button size="sm" variant="ink" type="button" loading={pending && !preview} disabled={!csv.trim() || pending} onClick={doPreview}>Preview</Button></div>
            {preview && (
              <div className="mt-4" data-testid="import-preview">
                <p className="text-sm font-semibold">{good} valid, {bad} with errors</p>
                <div className="mt-2 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm">
                  <thead className="text-xs text-grey-text"><tr><th>Line</th><th>Code</th><th>Title</th><th>Status</th></tr></thead>
                  <tbody>{preview.map((r) => (
                    <tr key={r.line} className="border-t border-mist" data-testid={r.errors.length ? "import-row-bad" : "import-row-ok"}>
                      <td className="py-1.5">{r.line}</td><td>{r.code}</td><td>{r.title}</td>
                      <td className={r.errors.length ? "text-danger" : "text-[#2F5A20]"}>{r.errors.length ? r.errors.join("; ") : "Ready"}</td>
                    </tr>))}</tbody>
                </table></div>
                <div className="mt-3"><Button size="sm" type="button" loading={pending} disabled={good === 0 || pending} onClick={doImport}>Import {good} valid row{good === 1 ? "" : "s"}</Button></div>
              </div>
            )}
            {report && (
              <div className="mt-4" role="status" data-testid="import-report">
                <p className="text-sm font-semibold">Imported {report.saved} course{report.saved === 1 ? "" : "s"}. {report.rejected.length} row{report.rejected.length === 1 ? "" : "s"} skipped.</p>
                <ul className="mt-1 list-disc pl-5 text-sm text-danger">{report.rejected.map((r) => <li key={r.line}>Line {r.line} ({r.code || "no code"}): {r.errors.join("; ")}</li>)}</ul>
              </div>
            )}
          </section>
        </div>

        <div className="space-y-5">
          <section className={card} aria-label="Course form">
            <h2 className="text-lg font-semibold">{form.id ? "Edit course" : "Add course"}</h2>
            <form onSubmit={submitCourse} className="mt-3 space-y-3" noValidate>
              <label className="block text-sm">Code<input className={field} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="CHM 101" /></label>
              <label className="block text-sm">Title<input className={field} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
              <label className="block text-sm">Department
                <select className={field} value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
                  <option value="">Choose…</option>{departments.filter((d) => !d.archived || d.id === form.departmentId).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select></label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-sm">Level<select className={field} value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>{[100, 200, 300, 400, 500].map((l) => <option key={l}>{l}</option>)}</select></label>
                <label className="block text-sm">Semester<select className={field} value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })}><option value="first">First</option><option value="second">Second</option></select></label>
              </div>
              {formErr && <p role="alert" className="text-sm text-danger">{formErr.error}</p>}
              <div className="flex gap-2">
                <Button size="sm" type="submit" loading={pending} disabled={pending}>{form.id ? "Save changes" : "Add course"}</Button>
                {form.id && <Button size="sm" variant="white" type="button" onClick={() => { setForm(blank); setFormErr(null); }}>Cancel</Button>}
              </div>
            </form>
          </section>

          <section className={card} aria-label="Departments">
            <h2 className="text-lg font-semibold">Departments</h2>
            {departments.length === 0 ? <p className="mt-2 text-sm text-text-2">No departments yet. Add the first one below.</p> : (
              <ul className="mt-2 divide-y divide-mist">
                {departments.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-2 py-1">
                    <span className={`text-sm ${d.archived ? "opacity-60" : ""}`}>{d.name}{d.archived && " (archived)"}</span>
                    <span className="whitespace-nowrap">
                      <button type="button" className={link} onClick={() => setDept({ id: d.id, name: d.name })}>Edit</button>
                      <button type="button" className={link} disabled={pending} onClick={() => run(archiveDepartment(d.id, !d.archived), d.archived ? "Department restored" : "Department archived")}>{d.archived ? "Restore" : "Archive"}</button>
                    </span>
                  </li>))}
              </ul>
            )}
            <form onSubmit={submitDept} className="mt-3 flex gap-2" noValidate>
              <input aria-label="Department name" className={field} placeholder={dept.id ? "Rename department" : "New department"} value={dept.name} onChange={(e) => setDept({ ...dept, name: e.target.value })} />
              <Button size="sm" type="submit" disabled={pending}>{dept.id ? "Save" : "Add"}</Button>
            </form>
            {deptErr && <p role="alert" className="mt-2 text-sm text-danger">{deptErr}</p>}
          </section>
        </div>
      </div>
    </>
  );
}
