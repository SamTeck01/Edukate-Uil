import "server-only";
import { createClient } from "@/lib/supabase/server";
import { nextExam, weekStartLagos } from "@/lib/study/focus";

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

  const [attemptsRes, dueRes] = await Promise.all([
    supabase.from("quiz_attempts").select("score_pct").eq("student_id", userId),
    supabase.from("flashcard_reviews").select("flashcards(material_id)").eq("student_id", userId).lte("due_at", new Date().toISOString()),
  ]);
  if (attemptsRes.error || dueRes.error) throw new Error("Could not load your dashboard");
  const attempts = attemptsRes.data;
  const averageScore = attempts.length ? Math.round(attempts.reduce((n, a) => n + a.score_pct, 0) / attempts.length) : null;
  const dueRows = dueRes.data.flatMap((r) => (r.flashcards ? [r.flashcards.material_id] : []));

  // A9 exam countdown, A5 focus length, A6 weekly goal (+ once-a-day in-app reminder via SECURITY DEFINER fn)
  const [examsRes, settingsRes, weekRes] = await Promise.all([
    courseIds.length ? supabase.from("exams").select("course_id, exam_at, student_id").in("course_id", courseIds) : Promise.resolve({ data: [], error: null }),
    supabase.from("user_settings").select("weekly_goal, focus_minutes").eq("user_id", userId).maybeSingle(),
    supabase.from("material_progress").select("material_id", { count: "exact", head: true }).eq("student_id", userId).eq("status", "completed").gte("completed_at", weekStartLagos().toISOString()),
  ]);
  if (examsRes.error || settingsRes.error || weekRes.error) throw new Error("Could not load your dashboard");
  const codeById = new Map(courses.map((c) => [c.id, c]));
  const exam = nextExam(examsRes.data ?? []);
  const examCourse = exam ? codeById.get(exam.course_id) : null;
  const goal = settingsRes.data?.weekly_goal ?? null;
  if (goal) await supabase.rpc("maybe_goal_reminder"); // best effort; at most one row per day

  const all = completedRes.data ?? [];
  const completed = all.filter((p) => p.status === "completed").length;

  return {
    profile: profileRes.data,
    courses: courses.map((c) => ({ ...c, materialCount: counts.get(c.id) ?? 0 })),
    continueLearning: (progressRes.data ?? []).filter((p) => p.materials),
    newMaterials,
    stats: { started: all.length, completed, quizzesTaken: attempts.length, averageScore },
    exam: exam && examCourse ? { days: exam.days, code: examCourse.code, title: examCourse.title } : null,
    focusMinutes: settingsRes.data?.focus_minutes ?? 25,
    goal: goal ? { target: goal, done: weekRes.count ?? 0 } : null,
    flashcardsDue: { count: dueRows.length, materialId: dueRows[0] ?? null },
  };
}
