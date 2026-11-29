import { Task01Icon } from "@hugeicons/core-free-icons";
import { EmptyState } from "@/components/ui/empty-state";
import { QuizRunner } from "@/features/study/quiz-runner";
import { GenerateGate } from "@/features/study/generate-gate";
import { RegenerateButton } from "@/features/study/regenerate-button";
import { loadStudyMaterial } from "@/features/study/queries";
import { StudyHeader, notReadyCopy } from "@/features/study/study-header";

export const metadata = { title: "Quiz — edukate" };
export const maxDuration = 60; // first open generates the questions

export default async function QuizPage({ params }: { params: Promise<{ materialId: string }> }) {
  const { supabase, material: m, isStaff } = await loadStudyMaterial((await params).materialId, "/quiz");
  const code = m.courses?.code ?? "Material";
  const header = <StudyHeader materialId={m.id} kicker={`${code} · Quiz`} title={m.title} />;

  if (m.ingest_status !== "ready") {
    const c = notReadyCopy(m.ingest_status);
    return <>{header}<EmptyState icon={Task01Icon} {...c} action={{ label: "Back to material", href: `/materials/${m.id}` }} /></>;
  }
  // The answer key and explanations are NOT sent to the browser before submission.
  const { data: qs, error } = await supabase.from("quiz_questions").select("id, question, options").eq("material_id", m.id).order("position");
  if (error) throw new Error("Could not load the quiz");
  if (!qs?.length) return <>{header}<GenerateGate materialId={m.id} kind="quiz" /></>;
  const questions = qs.map((q) => ({ id: q.id, question: q.question, options: q.options as string[] }));
  return (
    <>
      {header}
      <QuizRunner materialId={m.id} label={code} questions={questions} />
      {isStaff && <RegenerateButton materialId={m.id} kind="quiz" />}
    </>
  );
}
