/** SM-2 style scheduling for flashcards (pure, unit-tested). */
export type Rating = "again" | "hard" | "good" | "easy";
export const RATINGS: Rating[] = ["again", "hard", "good", "easy"];
export type CardState = { ease: number; intervalDays: number; reps: number };
export const NEW_CARD: CardState = { ease: 2.5, intervalDays: 0, reps: 0 };
const AGAIN_MINUTES = 10;
const round2 = (n: number) => Math.round(n * 100) / 100;

export function schedule(prev: CardState, rating: Rating, now = new Date()): CardState & { dueAt: Date } {
  let { ease, intervalDays: iv } = prev;
  const reps = prev.reps;
  if (rating === "again") {
    return { ease: Math.max(1.3, round2(ease - 0.2)), intervalDays: 0, reps: 0, dueAt: new Date(now.getTime() + AGAIN_MINUTES * 60_000) };
  }
  if (rating === "hard") { ease = Math.max(1.3, round2(ease - 0.15)); iv = Math.max(1, Math.round(Math.max(iv, 1) * 1.2)); }
  else if (rating === "good") { iv = reps === 0 ? 1 : reps === 1 ? 3 : Math.round(iv * ease); }
  else { ease = round2(ease + 0.15); iv = reps === 0 ? 4 : Math.max(iv + 1, Math.round(iv * ease * 1.3)); }
  return { ease, intervalDays: iv, reps: reps + 1, dueAt: new Date(now.getTime() + iv * 86_400_000) };
}

/** Label for the rating buttons, e.g. "10 min", "3 days". */
export function intervalLabel(prev: CardState, rating: Rating): string {
  const s = schedule(prev, rating);
  if (s.intervalDays === 0) return `${AGAIN_MINUTES} min`;
  return s.intervalDays === 1 ? "1 day" : `${s.intervalDays} days`;
}
