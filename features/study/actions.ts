"use server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { generate, type Chat, type GeneratedCard, type GeneratedQuestion } from "@/lib/ai/study";
import { getStaff } from "@/lib/supabase/staff";
import { streamChat } from "@/lib/ai/provider";
import { NEW_CARD, RATINGS, schedule, type Rating } from "@/lib/study/sm2";
import { QUIZ_MODES, scoreAnswers } from "@/lib/study/quiz";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const uuid = z.string().uuid();
const kindSchema = z.enum(["flashcards", "quiz"]);

const chat: Chat = async (messages) => {
  const { stream } = await streamChat(messages, { temperature: 0.2, maxTokens: 4000 });
  let out = "";
  for await (const d of stream) out += d;
  return out;
};

async function build(materialId: string, kind: "flashcards" | "quiz", replace: boolean): Promise<Result> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  const { data: m } = await supabase.from("materials").select("id, ingest_status").eq("id", materialId).maybeSingle();
  if (!m) return { ok: false, error: "Material not found." };
  if (m.ingest_status !== "ready") return { ok: false, error: "This material is not ready for study tools yet." };
  if (!replace) {
    const t = kind === "flashcards" ? "flashcards" : "quiz_questions";
    const { count } = await supabase.from(t).select("id", { count: "exact", head: true }).eq("material_id", materialId);
    if (count) return { ok: true };
  }
  const { data: chunks, error } = await supabase.from("material_chunks").select("page, content").eq("material_id", materialId).order("chunk_index").limit(300);
  if (error || !chunks?.length) return { ok: false, error: "This material has no readable text." };
  try {
    if (kind === "flashcards") {
      const cards = await generate<GeneratedCard>("flashcards", chunks, chat);
      const { error: e } = await supabase.rpc("save_flashcards", { p_material: materialId, p_cards: cards, p_replace: replace });
      if (e) throw new Error(e.message);
    } else {
      const qs = await generate<GeneratedQuestion>("quiz", chunks, chat);
      const { error: e } = await supabase.rpc("save_quiz_questions", { p_material: materialId, p_questions: qs, p_replace: replace });
      if (e) throw new Error(e.message);
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Buhari could not prepare this just now. Please try again." };
  }
}

/** Generated once per material, then reused for every student. */
export async function ensureStudySet(materialId: string, kind: "flashcards" | "quiz"): Promise<Result> {
  const id = uuid.safeParse(materialId); const k = kindSchema.safeParse(kind);
  if (!id.success || !k.success) return { ok: false, error: "Invalid request." };
  return build(id.data, k.data, false);
}

/** Staff only (also enforced inside save_* by is_staff()). */
export async function regenerateStudySet(materialId: string, kind: "flashcards" | "quiz"): Promise<Result> {
  const id = uuid.safeParse(materialId); const k = kindSchema.safeParse(kind);
  if (!id.success || !k.success) return { ok: false, error: "Invalid request." };
  const { profile } = await getStaff();
  if (!profile) return { ok: false, error: "Only staff can regenerate." };
  return build(id.data, k.data, true);
}

const rateSchema = z.object({ cardId: uuid, rating: z.enum(RATINGS as [Rating, ...Rating[]]) });
export async function rateCard(cardId: string, rating: Rating): Promise<Result<{ dueAt: string }>> {
  const p = rateSchema.safeParse({ cardId, rating });
  if (!p.success) return { ok: false, error: "Invalid rating." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  const { data: prev } = await supabase.from("flashcard_reviews").select("ease, interval_days, reps").eq("card_id", p.data.cardId).eq("student_id", user.id).maybeSingle();
  const next = schedule(prev ? { ease: Number(prev.ease), intervalDays: prev.interval_days, reps: prev.reps } : NEW_CARD, p.data.rating);
  const { error } = await supabase.from("flashcard_reviews").upsert({
    card_id: p.data.cardId, student_id: user.id, ease: next.ease, interval_days: next.intervalDays, reps: next.reps,
    due_at: next.dueAt.toISOString(), last_rating: p.data.rating, updated_at: new Date().toISOString(),
  });
  if (error) return { ok: false, error: "Could not save your rating." };
  return { ok: true, dueAt: next.dueAt.toISOString() };
}

const submitSchema = z.object({
  materialId: uuid,
  mode: z.enum(["short", "standard"]),
  answers: z.array(z.object({ questionId: uuid, chosen: z.number().int().min(0).max(3).nullable() })).min(1).max(20),
});
/** Scores on the server from the stored answer key; one attempt row per submit (retakes are separate attempts). */
export async function submitQuiz(input: z.infer<typeof submitSchema>): Promise<Result<{ attemptId: string }>> {
  const p = submitSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Invalid answers." };
  const { materialId, mode, answers } = p.data;
  if (answers.length > QUIZ_MODES[mode] || new Set(answers.map((a) => a.questionId)).size !== answers.length) return { ok: false, error: "Invalid answers." };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  const { data: qs } = await supabase.from("quiz_questions").select("id, correct_index").eq("material_id", materialId).in("id", answers.map((a) => a.questionId));
  if (!qs || qs.length !== answers.length) return { ok: false, error: "Those questions are no longer available. Please retake the quiz." };
  const key = new Map(qs.map((q) => [q.id, q.correct_index]));
  const s = scoreAnswers(answers.map((a) => ({ questionId: a.questionId, chosen: a.chosen, correctIndex: key.get(a.questionId)! })));
  const { data: att, error } = await supabase.from("quiz_attempts").insert({ student_id: user.id, material_id: materialId, mode, total: s.total, correct: s.correct, score_pct: s.pct }).select("id").single();
  if (error || !att) return { ok: false, error: "Could not save your result. Please try again." };
  const { error: e2 } = await supabase.from("quiz_attempt_answers").insert(answers.map((a, i) => ({
    attempt_id: att.id, question_id: a.questionId, position: i, chosen_index: a.chosen, is_correct: a.chosen !== null && a.chosen === key.get(a.questionId),
  })));
  if (e2) { await supabase.from("quiz_attempts").delete().eq("id", att.id).then(() => null, () => null); return { ok: false, error: "Could not save your result. Please try again." }; }
  return { ok: true, attemptId: att.id };
}
