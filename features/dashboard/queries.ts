import "server-only";
import { createClient } from "@/lib/supabase/server";

export async function getDashboard(userId: string) {
  const supabase = await createClient();

  const [profileRes, myCoursesRes, progressRes, completedRes] = await Promise.all([
    supabase.from("profiles").select("full_name, level, onboarded, departments(name)").eq("id", userId).single(),
    supabase.from("student_courses").select("course_id, courses(id, code, title)").eq("student_id", userId).order("added_at"),
    supabase.from("material_progress")
      .select("material_id, status, last_page, last_accessed_at, materials(id, title, material_type, page_count, courses(code))")
      .eq("student_id", userId).neq("status", "completed").order("last_accessed_at", { ascending: false }).limit(3),
    supabase.from("material_progress").select("status", { count: "exact", head: false }).eq("student_id", userId),
  ]);

  const error = profileRes.error ?? myCoursesRes.error ?? progressRes.error ?? completedRes.error;
  if (error || !profileRes.data) throw new Error("Could not load your dashboard");

  const courses = (myCoursesRes.data ?? []).flatMap((r) => (r.courses ? [r.courses] : []));
  const courseIds = courses.map((c) => c.id);

  let counts = new Map<string, number>();
  let newMaterials: { id: string; title: string; material_type: string; created_at: string; courses: { code: string } | null }[] = [];
  if (courseIds.length) {
    const [approved, latest] = await Promise.all([
      supabase.from("materials").select("course_id").eq("status", "approved").in("course_id", courseIds),
      supabase.from("materials").select("id, title, material_type, created_at, courses(code)")
        .eq("status", "approved").in("course_id", courseIds).order("created_at", { ascending: false }).limit(3),
    ]);
    if (approved.error || latest.error) throw new Error("Could not load your dashboard");
    counts = approved.data.reduce((m, r) => m.set(r.course_id, (m.get(r.course_id) ?? 0) + 1), new Map<string, number>());
    newMaterials = latest.data;
  }

  const all = completedRes.data ?? [];
  const completed = all.filter((p) => p.status === "completed").length;

  return {
    profile: profileRes.data,
    courses: courses.map((c) => ({ ...c, materialCount: counts.get(c.id) ?? 0 })),
    continueLearning: (progressRes.data ?? []).filter((p) => p.materials),
    newMaterials,
    // Quizzes arrive in Sprint 3 (S16); until then these are real zeros, shown as such.
    stats: { started: all.length, completed, quizzesTaken: 0, averageScore: null as number | null },
  };
}
