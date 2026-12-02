/**
 * One definition of "progress", used by the dashboard ring, My courses cards, Continue learning and My Learning,
 * so the same student never sees different numbers for the same thing.
 *
 * - A material counts as done when it's marked completed.
 * - A material's own % is 100 when done, otherwise how far through its pages the student got.
 * - A course's % is done ÷ approved materials in that course.
 * - Overall % is done ÷ approved materials across the student's courses (or ÷ materials started, if no courses yet).
 */
export type ProgressRow = { material_id: string; status: string; last_page: number | null; course_id: string | null; page_count: number | null };

export function materialPct(p: Pick<ProgressRow, "status" | "last_page" | "page_count">): number {
  if (p.status === "completed") return 100;
  if (!p.page_count || !p.last_page) return 0;
  return Math.min(99, Math.round((p.last_page / p.page_count) * 100));
}

export function summarise(courseIds: string[], approvedByCourse: Map<string, number>, rows: ProgressRow[]) {
  const perCourse = new Map<string, { done: number; total: number; studied: number; pct: number }>();
  for (const id of courseIds) {
    const mine = rows.filter((r) => r.course_id === id);
    const done = mine.filter((r) => r.status === "completed").length;
    const total = Math.max(approvedByCourse.get(id) ?? 0, done);
    perCourse.set(id, { done, total, studied: mine.length, pct: total ? Math.round((done / total) * 100) : 0 });
  }
  const completed = rows.filter((r) => r.status === "completed").length;
  const inCourses = [...perCourse.values()];
  const courseTotal = inCourses.reduce((n, c) => n + c.total, 0);
  const courseDone = inCourses.reduce((n, c) => n + c.done, 0);
  const overall = courseTotal
    ? { done: courseDone, total: courseTotal, pct: Math.round((courseDone / courseTotal) * 100), basis: "courses" as const }
    : { done: completed, total: rows.length, pct: rows.length ? Math.round((completed / rows.length) * 100) : 0, basis: "started" as const };
  return { perCourse, overall, completed, started: rows.length };
}
