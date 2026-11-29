import "server-only";
import { createClient } from "@/lib/supabase/server";

export type Revision = { key: string; kind: "flashcards" | "quiz" | "material"; title: string; sub: string; href: string; action: string };

export async function getMyLearning(userId: string) {
  const supabase = await createClient();
  const [coursesRes, progressRes, attemptsRes, dueRes, eventsRes] = await Promise.all([
    supabase.from("student_courses").select("courses(id, code, title)").eq("student_id", userId).order("added_at"),
    supabase.from("material_progress").select("material_id, status, last_page, last_accessed_at, materials(id, title, course_id, page_count, courses(code))").eq("student_id", userId).order("last_accessed_at", { ascending: false }),
    supabase.from("quiz_attempts").select("id, material_id, score_pct, created_at, materials(title, courses(code))").eq("student_id", userId).order("created_at", { ascending: false }),
    supabase.from("flashcard_reviews").select("flashcards(material_id, materials(title, courses(code)))").eq("student_id", userId).lte("due_at", new Date().toISOString()),
    supabase.from("activity_events").select("id, type, ref_id, meta, created_at").eq("student_id", userId).order("created_at", { ascending: false }).limit(20),
  ]);
  const err = coursesRes.error ?? progressRes.error ?? attemptsRes.error ?? dueRes.error ?? eventsRes.error;
  if (err) throw new Error("Could not load My Learning");

  const courses = (coursesRes.data ?? []).flatMap((r) => (r.courses ? [r.courses] : []));
  const progress = (progressRes.data ?? []).filter((p) => p.materials);
  const attempts = attemptsRes.data ?? [];

  const courseIds = courses.map((c) => c.id);
  const approved = new Map<string, number>();
  if (courseIds.length) {
    const { data, error } = await supabase.from("materials").select("course_id").eq("status", "approved").in("course_id", courseIds);
    if (error) throw new Error("Could not load My Learning");
    for (const r of data) approved.set(r.course_id, (approved.get(r.course_id) ?? 0) + 1);
  }
  const lastQuiz = new Map<string, number>();
  for (const a of attempts) { // newest first
    const cid = progress.find((p) => p.material_id === a.material_id)?.materials?.course_id;
    if (cid && !lastQuiz.has(cid)) lastQuiz.set(cid, a.score_pct);
  }
  const courseRows = courses.map((c) => {
    const mine = progress.filter((p) => p.materials!.course_id === c.id);
    const done = mine.filter((p) => p.status === "completed").length;
    return { ...c, total: approved.get(c.id) ?? 0, done, studied: mine.length, lastQuiz: lastQuiz.get(c.id) ?? null };
  });

  // Wrong answers from recent attempts (answer keys stay hidden: is_correct + topic only).
  const recent = attempts.slice(0, 10);
  const revision: Revision[] = [];
  if (recent.length) {
    const { data: wrong, error } = await supabase.from("quiz_attempt_answers").select("attempt_id, quiz_questions(topic)").eq("is_correct", false).in("attempt_id", recent.map((a) => a.id));
    if (error) throw new Error("Could not load My Learning");
    for (const a of recent) {
      const w = (wrong ?? []).filter((x) => x.attempt_id === a.id);
      if (!w.length) continue;
      const topics = [...new Set(w.map((x) => x.quiz_questions?.topic).filter(Boolean))].slice(0, 2).join(", ");
      revision.push({
        key: `q-${a.id}`, kind: "quiz", title: `${w.length} missed question${w.length > 1 ? "s" : ""}`,
        sub: `${a.materials?.courses?.code ?? ""} · ${a.materials?.title ?? "Quiz"}${topics ? ` · ${topics}` : ""}`,
        href: `/quiz/${a.material_id}/results/${a.id}`, action: "Review",
      });
    }
  }
  const due = new Map<string, { n: number; title: string; code: string }>();
  for (const r of dueRes.data ?? []) {
    const f = r.flashcards; if (!f) continue;
    const cur = due.get(f.material_id) ?? { n: 0, title: f.materials?.title ?? "Flashcards", code: f.materials?.courses?.code ?? "" };
    due.set(f.material_id, { ...cur, n: cur.n + 1 });
  }
  const flashcardsDue = [...due.values()].reduce((n, d) => n + d.n, 0);
  for (const [mid, d] of due) revision.unshift({ key: `f-${mid}`, kind: "flashcards", title: `${d.n} flashcard${d.n > 1 ? "s" : ""} due`, sub: `${d.code} · ${d.title}`, href: `/flashcards/${mid}`, action: "Review" });
  for (const p of progress.filter((p) => p.status !== "completed")) {
    revision.push({ key: `m-${p.material_id}`, kind: "material", title: p.materials!.title, sub: `${p.materials!.courses?.code ?? ""} · ${p.status === "opened" ? "Opened, not finished" : "In progress"}`, href: `/materials/${p.material_id}`, action: "Continue" });
  }

  const events = eventsRes.data ?? [];
  const refIds = [...new Set(events.flatMap((e) => (e.ref_id ? [e.ref_id] : [])))];
  const titles = new Map<string, { title: string; code: string }>();
  if (refIds.length) {
    const { data } = await supabase.from("materials").select("id, title, courses(code)").in("id", refIds);
    for (const m of data ?? []) titles.set(m.id, { title: m.title, code: m.courses?.code ?? "" });
  }

  const scores = attempts.map((a) => a.score_pct);
  return {
    stats: {
      completed: progress.filter((p) => p.status === "completed").length,
      inProgress: progress.filter((p) => p.status !== "completed").length,
      quizzes: attempts.length,
      average: scores.length ? Math.round(scores.reduce((n, s) => n + s, 0) / scores.length) : null,
      flashcardsDue,
    },
    courses: courseRows,
    inProgress: progress.filter((p) => p.status !== "completed").slice(0, 5),
    revision,
    events: events.map((e) => ({ ...e, material: e.ref_id ? titles.get(e.ref_id) ?? null : null })),
  };
}
