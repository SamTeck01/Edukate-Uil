import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import { summarise, type ProgressRow } from "./progress";

type Db = SupabaseClient<Database>;
type Enums = Database["public"]["Enums"];
export type Course = { id: string; code: string; title: string };
export type ProgressMaterial = { id: string; title: string; material_type: Enums["material_type"]; page_count: number | null; course_id: string; courses: { code: string } | null };
export type ProgressEntry = { material_id: string; status: Enums["progress_status"]; last_page: number | null; last_accessed_at: string; materials: ProgressMaterial };

/** The single source for the student's courses + material progress (live, approved materials only). */
export async function loadStudyProgress(supabase: Db, userId: string) {
  const [coursesRes, progressRes] = await Promise.all([
    supabase.from("student_courses").select("courses(id, code, title)").eq("student_id", userId).order("added_at"),
    supabase.from("material_progress")
      .select("material_id, status, last_page, last_accessed_at, materials!inner(id, title, material_type, page_count, course_id, status, deleted_at, courses(code))")
      .eq("student_id", userId).eq("materials.status", "approved").is("materials.deleted_at", null)
      .order("last_accessed_at", { ascending: false }),
  ]);
  if (coursesRes.error || progressRes.error) throw new Error("Could not load your progress");
  const courses: Course[] = (coursesRes.data ?? []).flatMap((r) => (r.courses ? [r.courses as Course] : []));
  const entries = (progressRes.data ?? []) as unknown as ProgressEntry[];

  const approvedByCourse = new Map<string, number>();
  if (courses.length) {
    const { data, error } = await supabase.from("materials").select("course_id").eq("status", "approved").is("deleted_at", null).in("course_id", courses.map((c) => c.id));
    if (error) throw new Error("Could not load your progress");
    for (const r of data) approvedByCourse.set(r.course_id, (approvedByCourse.get(r.course_id) ?? 0) + 1);
  }
  const rows: ProgressRow[] = entries.map((e) => ({ material_id: e.material_id, status: e.status, last_page: e.last_page, course_id: e.materials.course_id, page_count: e.materials.page_count }));
  return { courses, entries, approvedByCourse, ...summarise(courses.map((c) => c.id), approvedByCourse, rows) };
}
