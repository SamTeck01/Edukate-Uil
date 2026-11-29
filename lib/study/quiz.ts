/** Quiz helpers (pure, unit-tested). */
export const QUIZ_MODES = { short: 5, standard: 10 } as const;
export type QuizMode = keyof typeof QUIZ_MODES;

export type Scored = { questionId: string; chosen: number | null; correctIndex: number };
export function scoreAnswers(items: Scored[]) {
  const correct = items.filter((i) => i.chosen !== null && i.chosen === i.correctIndex).length;
  const total = items.length;
  return { correct, total, pct: total ? Math.round((correct / total) * 100) : 0 };
}

/** Pick `n` items at random (Fisher–Yates on a copy). */
export function pickQuestions<T>(pool: T[], n: number, rand = Math.random): T[] {
  const a = [...pool];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, Math.min(n, a.length));
}

export const headline = (pct: number) => (pct >= 80 ? "Strong work." : pct >= 50 ? "Good start." : "Keep practising.");
