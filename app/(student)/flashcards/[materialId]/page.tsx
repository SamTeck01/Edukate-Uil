import { Cards02Icon } from "@hugeicons/core-free-icons";
import { EmptyState } from "@/components/ui/empty-state";
import { Deck } from "@/features/study/deck";
import { GenerateGate } from "@/features/study/generate-gate";
import { RegenerateButton } from "@/features/study/regenerate-button";
import { loadStudyMaterial } from "@/features/study/queries";
import { StudyHeader, notReadyCopy } from "@/features/study/study-header";
import type { CardState } from "@/lib/study/sm2";

export const metadata = { title: "Flashcards — edukate" };
export const maxDuration = 60; // first open generates the deck

export default async function FlashcardsPage({ params }: { params: Promise<{ materialId: string }> }) {
  const { supabase, user, material: m, isStaff } = await loadStudyMaterial((await params).materialId, "/flashcards");
  const code = m.courses?.code ?? "Material";
  const header = <StudyHeader materialId={m.id} kicker={`${code} · Flashcards`} title={m.title} />;

  if (m.ingest_status !== "ready") {
    const c = notReadyCopy(m.ingest_status);
    return <>{header}<EmptyState icon={Cards02Icon} {...c} action={{ label: "Back to material", href: `/materials/${m.id}` }} /></>;
  }

  const { data: cards, error } = await supabase.from("flashcards").select("id, front, back, page").eq("material_id", m.id).order("position");
  if (error) throw new Error("Could not load flashcards");
  if (!cards?.length) return <>{header}<GenerateGate materialId={m.id} kind="flashcards" /></>;

  const { data: reviews } = await supabase.from("flashcard_reviews").select("card_id, ease, interval_days, reps, due_at").eq("student_id", user.id).in("card_id", cards.map((c) => c.id));
  const now = Date.now();
  const states: Record<string, CardState> = {};
  const reviewed = new Map<string, number>();
  for (const r of reviews ?? []) { states[r.card_id] = { ease: Number(r.ease), intervalDays: r.interval_days, reps: r.reps }; reviewed.set(r.card_id, new Date(r.due_at).getTime()); }
  const dueIds = cards.filter((c) => !reviewed.has(c.id) || reviewed.get(c.id)! <= now).map((c) => c.id);

  return (
    <>
      {header}
      <Deck materialId={m.id} label={code} cards={cards} states={states} dueIds={dueIds} isStaff={isStaff} />
      {isStaff && <RegenerateButton materialId={m.id} kind="flashcards" />}
    </>
  );
}
