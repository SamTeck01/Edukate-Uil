/** Grounded flashcard / quiz generation: prompt building + strict validation. Pure — the chat function is injected. */
import { z } from "zod";

export type SourceChunk = { page: number; content: string };
export type Chat = (messages: { role: "system" | "user"; content: string }[]) => Promise<string>;

const page = z.number().int().min(1);
export const flashcardsSchema = z.array(z.object({ front: z.string().trim().min(3).max(500), back: z.string().trim().min(2).max(1000), page })).min(4).max(30);
export const questionsSchema = z.array(z.object({
  question: z.string().trim().min(5).max(500),
  options: z.array(z.string().trim().min(1).max(300)).length(4),
  correct_index: z.number().int().min(0).max(3),
  explanation: z.string().trim().min(3).max(800),
  topic: z.string().trim().min(2).max(80),
  page,
})).min(5).max(20);
export type GeneratedCard = z.infer<typeof flashcardsSchema>[number];
export type GeneratedQuestion = z.infer<typeof questionsSchema>[number];

/** Pull the first JSON array out of a model reply (handles <think> blocks and code fences). */
export function extractJson(text: string): unknown {
  const t = text.replace(/<think>[\s\S]*?<\/think>/g, "").replace(/```(?:json)?/g, "");
  const start = t.indexOf("[");
  const end = t.lastIndexOf("]");
  if (start < 0 || end <= start) throw new Error("No JSON array in model reply");
  return JSON.parse(t.slice(start, end + 1));
}

/** Evenly sample chunks (keeping page order) until ~maxChars; each labelled with its page. */
export function buildContext(chunks: SourceChunk[], maxChars = 14_000): string {
  const total = chunks.reduce((n, c) => n + c.content.length + 12, 0);
  const keep = total <= maxChars ? chunks : chunks.filter((_, i) => i % Math.ceil(total / maxChars) === 0);
  let out = "";
  for (const c of keep) {
    const piece = `[p.${c.page}]\n${c.content}\n\n`;
    if (out.length + piece.length > maxChars) break;
    out += piece;
  }
  return out;
}

const snapPage = (p: number, pages: number[]) => (pages.includes(p) ? p : pages.reduce((b, x) => (Math.abs(x - p) < Math.abs(b - p) ? x : b), pages[0]));

const SYSTEM = "You write study material strictly from the provided lecture text. Use ONLY facts in the text; never invent. Reply with a JSON array only, no prose.";

export async function generate<T>(kind: "flashcards" | "quiz", chunks: SourceChunk[], chat: Chat): Promise<T[]> {
  if (!chunks.length) throw new Error("No source text");
  const pages = [...new Set(chunks.map((c) => c.page))].sort((a, b) => a - b);
  const ctx = buildContext(chunks);
  const ask = kind === "flashcards"
    ? `From the text below write 12 flashcards. Return a JSON array of objects {"front": question or prompt, "back": concise answer, "page": page number the answer comes from}. Each "page" must be one of the [p.N] markers.\n\nTEXT:\n${ctx}`
    : `From the text below write 10 multiple-choice questions. Return a JSON array of objects {"question": string, "options": [exactly 4 strings], "correct_index": 0-3, "explanation": why the answer is right, "topic": short topic name, "page": page number from a [p.N] marker}. Make distractors plausible and only one option correct.\n\nTEXT:\n${ctx}`;
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const reply = await chat([{ role: "system", content: SYSTEM }, { role: "user", content: ask }]);
      const raw = extractJson(reply);
      const parsed = (kind === "flashcards" ? flashcardsSchema : questionsSchema).parse(raw) as { page: number }[];
      return parsed.map((x) => ({ ...x, page: snapPage(x.page, pages) })) as T[];
    } catch (e) { lastErr = e; }
  }
  throw new Error(`Could not generate ${kind}: ${(lastErr as Error)?.message ?? "invalid output"}`);
}
