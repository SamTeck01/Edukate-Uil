// Pure helpers: exam countdown (Africa/Lagos, UTC+1, no DST), weekly goal, wall-clock focus timer.
const LAGOS_MS = 3_600_000;
const DAY_MS = 86_400_000;
const lagosDay = (d: Date) => Math.floor((d.getTime() + LAGOS_MS) / DAY_MS);

/** Whole calendar days from `now` to `examAt` in Lagos time (0 = today). */
export function daysUntil(examAt: Date | string, now: Date = new Date()): number {
  return lagosDay(new Date(examAt)) - lagosDay(now);
}

/** Lagos-calendar date (YYYY-MM-DD) → timestamp at 09:00 Lagos. */
export const examDateToIso = (ymd: string) => new Date(`${ymd}T09:00:00+01:00`).toISOString();
export const isoToLagosYmd = (iso: string) => new Date(new Date(iso).getTime() + LAGOS_MS).toISOString().slice(0, 10);

/** Nearest exam that is today or later; null when none. */
export function nextExam<T extends { exam_at: string }>(exams: T[], now: Date = new Date()): (T & { days: number }) | null {
  const upcoming = exams.map((e) => ({ ...e, days: daysUntil(e.exam_at, now) })).filter((e) => e.days >= 0).sort((a, b) => a.days - b.days);
  return upcoming[0] ?? null;
}

/** Monday 00:00 Lagos of the week containing `now`. */
export function weekStartLagos(now: Date = new Date()): Date {
  const day = lagosDay(now);
  const isoDow = (day + 3) % 7; // 1970-01-01 was a Thursday → Monday = 0
  return new Date((day - isoDow) * DAY_MS - LAGOS_MS);
}

export function goalPct(done: number, goal: number): number {
  return goal > 0 ? Math.min(100, Math.round((done / goal) * 100)) : 0;
}

// ---- Focus timer: wall-clock based, so it survives tab switches and navigation. ----
export type TimerState =
  | { status: "idle" }
  | { status: "running"; startedAt: number; startMs: number; accumulatedMs: number; durationMin: number; materialId: string | null }
  | { status: "paused"; startedAt: number; accumulatedMs: number; durationMin: number; materialId: string | null };

export const elapsedMs = (s: TimerState, now: number): number =>
  s.status === "running" ? s.accumulatedMs + Math.max(0, now - s.startMs) : s.status === "paused" ? s.accumulatedMs : 0;

export const remainingMs = (s: TimerState, now: number): number =>
  s.status === "idle" ? 0 : Math.max(0, s.durationMin * 60_000 - elapsedMs(s, now));

export const isDone = (s: TimerState, now: number) => s.status !== "idle" && remainingMs(s, now) === 0;

export function pause(s: TimerState, now: number): TimerState {
  return s.status === "running" ? { status: "paused", startedAt: s.startedAt, accumulatedMs: elapsedMs(s, now), durationMin: s.durationMin, materialId: s.materialId } : s;
}
export function resume(s: TimerState, now: number): TimerState {
  return s.status === "paused" ? { status: "running", startedAt: s.startedAt, startMs: now, accumulatedMs: s.accumulatedMs, durationMin: s.durationMin, materialId: s.materialId } : s;
}
export const start = (now: number, durationMin: number, materialId: string | null): TimerState =>
  ({ status: "running", startedAt: now, startMs: now, accumulatedMs: 0, durationMin, materialId });

export const fmt = (ms: number) => {
  const t = Math.ceil(ms / 1000);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};
