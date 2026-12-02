import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import type { CourseChoice } from "./courses-step";

/** Every active course, with the student's own department + level marked as suggested (listed first). */
export async function loadCourseChoices(supabase: SupabaseClient<Database>, deptId: string | null, level: number | null): Promise<CourseChoice[]> {
  const { data, error } = await supabase.from("courses").select("id, code, title, level, department_id, departments(name)").is("archived_at", null).order("code");
  if (error) throw new Error("Could not load courses");
  return (data ?? [])
    .map((c) => ({
      id: c.id, code: c.code, title: c.title, level: c.level,
      dept: (c.departments as { name: string } | null)?.name ?? "",
      suggested: c.department_id === deptId && c.level === level,
    }))
    .sort((a, b) => Number(b.suggested) - Number(a.suggested) || a.level - b.level || a.code.localeCompare(b.code));
}
