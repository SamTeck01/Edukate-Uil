/** Pure Buhari prompt/citation/limit helpers (no server-only, unit-tested). */
export const REFUSAL = "The material doesn't cover this.";
export const DAILY_LIMIT = 50;
export type Mode = "explain" | "guide";
export type SummaryKind = "summary" | "simple";
export type Chunk = { page: number; content: string };
export type Msg = { role: "system" | "user" | "assistant"; content: string };

const GROUND = `You are Buhari, a study assistant for University of Ibadan students. Answer ONLY from the SOURCE excerpts of the selected material. Never use outside knowledge, never mention other materials. Cite the page of every claim as (p. N), using only page numbers shown in the excerpts. If the excerpts do not support an answer, reply exactly: ${REFUSAL}`;

const fmt = (chunks: Chunk[]) => chunks.map((c) => `[Page ${c.page}]\n${c.content}`).join("\n\n");

export function buildAskMessages(o: { title: string; mode: Mode; chunks: Chunk[]; history: Msg[]; question: string; showAnswer?: boolean }): Msg[] {
  const guide = o.mode === "guide" && !o.showAnswer
    ? "\nMODE: Guide me. Give ONE short hint or leading question (cite the page) and ask the student to try. Do NOT state the final answer."
    : o.mode === "guide" ? "\nMODE: The student tapped Show answer. Now give the full answer with page citations." : "\nMODE: Explain clearly and concisely.";
  const system = `${GROUND}${guide}\n\nMATERIAL: ${o.title}\n\nSOURCE:\n${o.chunks.length ? fmt(o.chunks) : "(no relevant excerpts found)"}`;
  return [{ role: "system", content: system }, ...o.history.slice(-8), { role: "user", content: o.question }];
}

const KIND_RULES: Record<SummaryKind, string> = {
  summary: "Write for a university student revising for an exam.",
  simple: "Explain in plain, simple language for a first-year student, using short sentences and everyday analogies. Avoid jargon unless you define it.",
};
export function buildSummaryMessages(title: string, kind: SummaryKind, chunks: Chunk[]): Msg[] {
  return [
    { role: "system", content: `You summarise ONE course material using only the SOURCE excerpts. ${KIND_RULES[kind]} Output markdown with exactly these sections:\n## In short\n(2-3 sentences)\n## Key points\n(5-8 bullets, each ending with its page like (p. 4))\n## Terms to know\n(4-8 bullets: **term** - short definition)\nCite only page numbers shown in the excerpts. Do not invent content.` },
    { role: "user", content: `MATERIAL: ${title}\n\nSOURCE:\n${fmt(chunks)}` },
  ];
}

/** Spread up to maxChars of chunks evenly across the material, in page order. */
export function pickSummaryChunks(all: Chunk[], maxChars = 14000): Chunk[] {
  const sorted = [...all].sort((a, b) => a.page - b.page);
  const total = sorted.reduce((n, c) => n + c.content.length, 0);
  if (total <= maxChars) return sorted;
  const step = Math.max(1, Math.floor(total / maxChars));
  const out: Chunk[] = [];
  let used = 0;
  for (let i = 0; i < sorted.length && used < maxChars; i += step) {
    const c = { ...sorted[i], content: sorted[i].content.slice(0, 1800) };
    out.push(c);
    used += c.content.length;
  }
  return out;
}

/** Pages cited as "(p. 4)", "p. 15–16", "(pp. 3, 5)". Only pages in `valid` (when given) are kept. */
export function parseCitations(text: string, valid?: Iterable<number>): number[] {
  const ok = valid ? new Set(valid) : null;
  const pages = new Set<number>();
  for (const m of text.matchAll(/\bpp?\.\s*(\d+(?:\s*[-–,&]\s*\d+)*)/gi)) {
    for (const part of m[1].split(/\s*[,&]\s*/)) {
      const [a, b] = part.split(/\s*[-–]\s*/).map(Number);
      const end = b && b >= a && b - a < 30 ? b : a;
      for (let n = a; n <= end; n++) pages.add(n);
    }
  }
  return [...pages].filter((n) => !ok || ok.has(n)).sort((a, b) => a - b);
}

export const isRefusal = (t: string) => t.trim().startsWith(REFUSAL);
export const dailyState = (used: number, limit = DAILY_LIMIT) => ({ used, limit, left: Math.max(0, limit - used), blocked: used >= limit });

export type ParsedSummary = { short: string; points: { text: string; pages: number[] }[]; terms: string[] };
export function parseSummary(md: string): ParsedSummary {
  const sec = (name: string) => new RegExp(`##\\s*${name}[^\\n]*\\n([\\s\\S]*?)(?=\\n##\\s|$)`, "i").exec(md)?.[1].trim() ?? "";
  const bullets = (s: string) => s.split("\n").map((l) => l.replace(/^\s*[-*•]\s*/, "").trim()).filter(Boolean);
  return {
    short: sec("In short"),
    points: bullets(sec("Key points")).map((t) => ({ text: t.replace(/\s*\(?\bpp?\.\s*[\d\s,–-]+\)?\.?\s*$/i, "").trim(), pages: parseCitations(t) })),
    terms: bullets(sec("Terms to know")),
  };
}
