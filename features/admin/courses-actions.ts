"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getStaff } from "@/lib/supabase/staff";
import { courseSchema, departmentSchema, normCode, parseSemester, prettyCode, toImportRows } from "./courses-schema";

export type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string; field?: string };
export type PreviewRow = { line: number; code: string; title: string; department: string; level: string; semester: string; errors: string[] };

/** Course management is admin-only: re-checked here on every call (moderators are refused). */
async function admin() {
  const { supabase, user, profile } = await getStaff();
  if (!user || profile?.role !== "admin") return null;
  return { supabase, uid: user.id };
}
type Admin = NonNullable<Awaited<ReturnType<typeof admin>>>;
const DENIED = { ok: false as const, error: "Only administrators can manage courses." };
const FAIL = { ok: false as const, error: "Couldn’t save that. Please try again." };
const refresh = () => { revalidatePath("/admin/courses"); revalidatePath("/library"); revalidatePath("/upload"); };
const audit = (a: Admin, action: string, entity: string, entity_id: string | null, details: Record<string, unknown>) =>
  a.supabase.from("audit_log").insert({ actor_id: a.uid, action, entity, entity_id, details: details as never });

export async function saveCourse(input: unknown): Promise<Result> {
  const p = courseSchema.safeParse(input);
  if (!p.success) { const i = p.error.issues[0]; return { ok: false, error: i.message, field: String(i.path[0] ?? "") }; }
  const a = await admin(); if (!a) return DENIED;
  const v = p.data; const code = prettyCode(v.code);
  const { data: all } = await a.supabase.from("courses").select("id, code");
  if ((all ?? []).some((c) => normCode(c.code) === normCode(code) && c.id !== v.id)) return { ok: false, error: `A course with the code ${code} already exists.`, field: "code" };
  const row = { code, title: v.title, department_id: v.departmentId, level: v.level, semester: v.semester };
  const { data, error } = v.id
    ? await a.supabase.from("courses").update(row).eq("id", v.id).select("id").single()
    : await a.supabase.from("courses").insert(row).select("id").single();
  if (error || !data) return error?.code === "23505" ? { ok: false, error: `A course with the code ${code} already exists.`, field: "code" } : FAIL;
  await audit(a, v.id ? "course.updated" : "course.created", "course", data.id, row);
  refresh(); return { ok: true };
}

export async function archiveCourse(id: string, archived: boolean): Promise<Result> {
  if (!z.string().uuid().safeParse(id).success) return FAIL;
  const a = await admin(); if (!a) return DENIED;
  const { error } = await a.supabase.from("courses").update({ archived_at: archived ? new Date().toISOString() : null }).eq("id", id);
  if (error) return FAIL;
  await audit(a, archived ? "course.archived" : "course.restored", "course", id, {});
  refresh(); return { ok: true };
}

export async function saveDepartment(input: unknown): Promise<Result> {
  const p = departmentSchema.safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0].message, field: "name" };
  const a = await admin(); if (!a) return DENIED;
  const { id, name } = p.data;
  const { data, error } = id
    ? await a.supabase.from("departments").update({ name }).eq("id", id).select("id").single()
    : await a.supabase.from("departments").insert({ name }).select("id").single();
  if (error || !data) return error?.code === "23505" ? { ok: false, error: "A department with that name already exists.", field: "name" } : FAIL;
  await audit(a, id ? "department.updated" : "department.created", "department", data.id, { name });
  refresh(); return { ok: true };
}

export async function archiveDepartment(id: string, archived: boolean): Promise<Result> {
  if (!z.string().uuid().safeParse(id).success) return FAIL;
  const a = await admin(); if (!a) return DENIED;
  const { error } = await a.supabase.from("departments").update({ archived_at: archived ? new Date().toISOString() : null }).eq("id", id);
  if (error) return FAIL;
  await audit(a, archived ? "department.archived" : "department.restored", "department", id, {});
  refresh(); return { ok: true };
}

async function validateImport(csv: string, a: Admin) {
  const parsed = toImportRows(csv);
  if (parsed.error) return { error: parsed.error, rows: [] as PreviewRow[], valid: [] as Record<string, unknown>[] };
  const [{ data: depts }, { data: courses }] = await Promise.all([a.supabase.from("departments").select("id, name"), a.supabase.from("courses").select("code")]);
  const deptBy = new Map((depts ?? []).map((d) => [d.name.trim().toLowerCase(), d.id]));
  const seen = new Set((courses ?? []).map((c) => normCode(c.code)));
  const valid: Record<string, unknown>[] = [];
  const rows = parsed.rows.map((r): PreviewRow => {
    const errors: string[] = [];
    const code = courseSchema.shape.code.safeParse(r.code);
    if (!code.success) errors.push(r.code ? "Invalid code (use e.g. CHM 101)" : "Code is required");
    if (r.title.length < 3) errors.push("Title is required (3+ characters)");
    const dept = deptBy.get(r.department.trim().toLowerCase());
    if (!dept) errors.push(r.department ? `Unknown department “${r.department}”` : "Department is required");
    const level = Number(r.level);
    if (![100, 200, 300, 400, 500].includes(level)) errors.push("Level must be 100, 200, 300, 400 or 500");
    const sem = parseSemester(r.semester);
    if (!sem) errors.push("Semester must be first or second");
    if (code.success) {
      const n = normCode(r.code);
      if (seen.has(n)) errors.push("Duplicate course code");
      else { seen.add(n); if (!errors.length) valid.push({ code: prettyCode(r.code), title: r.title, department_id: dept, level, semester: sem }); }
    }
    return { ...r, errors };
  });
  return { error: null, rows, valid };
}

export async function previewImport(csv: string): Promise<Result<{ rows: PreviewRow[] }>> {
  const a = await admin(); if (!a) return DENIED;
  if (typeof csv !== "string" || csv.length > 500_000) return { ok: false, error: "That file is too large." };
  const r = await validateImport(csv, a);
  return r.error ? { ok: false, error: r.error } : { ok: true, rows: r.rows };
}

/** Re-validates server-side and saves only the valid rows; returns the rejected ones. */
export async function commitImport(csv: string): Promise<Result<{ saved: number; rejected: PreviewRow[] }>> {
  const a = await admin(); if (!a) return DENIED;
  if (typeof csv !== "string" || csv.length > 500_000) return { ok: false, error: "That file is too large." };
  const r = await validateImport(csv, a);
  if (r.error) return { ok: false, error: r.error };
  if (!r.valid.length) return { ok: false, error: "No valid rows to import." };
  const { error } = await a.supabase.from("courses").insert(r.valid as never);
  if (error) return FAIL;
  const rejected = r.rows.filter((x) => x.errors.length);
  await audit(a, "course.imported", "course", null, { saved: r.valid.length, rejected: rejected.length });
  refresh(); return { ok: true, saved: r.valid.length, rejected };
}

/** Official exam date (student_id null). `local` is "YYYY-MM-DDTHH:mm" in Africa/Lagos (UTC+1, no DST); empty clears it. */
export async function setExam(courseId: string, local: string): Promise<Result> {
  if (!z.string().uuid().safeParse(courseId).success) return FAIL;
  if (local && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return { ok: false, error: "Enter a valid date and time." };
  const a = await admin(); if (!a) return DENIED;
  if (!local) {
    const { error } = await a.supabase.from("exams").delete().eq("course_id", courseId).is("student_id", null);
    if (error) return FAIL;
  } else {
    const d = new Date(`${local}:00+01:00`);
    if (Number.isNaN(d.getTime())) return { ok: false, error: "Enter a valid date and time." };
    const exam_at = d.toISOString();
    const { data: ex } = await a.supabase.from("exams").select("id").eq("course_id", courseId).is("student_id", null).maybeSingle();
    const { error } = ex ? await a.supabase.from("exams").update({ exam_at }).eq("id", ex.id) : await a.supabase.from("exams").insert({ course_id: courseId, exam_at });
    if (error) return FAIL;
  }
  await audit(a, local ? "exam.set" : "exam.cleared", "course", courseId, { exam_at_lagos: local || null });
  refresh(); return { ok: true };
}
