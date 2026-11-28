import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function getProfilePage(userId: string) {
  const supabase = await createClient();
  const [p, courses, completed, uploads] = await Promise.all([
    supabase.from("profiles").select("full_name, avatar_url, level, department_id, departments(name)").eq("id", userId).single(),
    supabase.from("student_courses").select("courses(code)").eq("student_id", userId).order("added_at"),
    supabase.from("material_progress").select("material_id", { count: "exact", head: true }).eq("student_id", userId).eq("status", "completed"),
    supabase.from("materials").select("status").eq("uploader_id", userId),
  ]);
  if (p.error || courses.error || completed.error || uploads.error) throw new Error("Could not load your profile");
  const ups = uploads.data ?? [];
  return {
    profile: p.data,
    courseCodes: (courses.data ?? []).flatMap((r) => (r.courses ? [r.courses.code] : [])),
    completed: completed.count ?? 0,
    uploads: ups.length,
    needsCorrection: ups.filter((u) => u.status === "needs_correction").length,
  };
}
