import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { QuizHistory, type Attempt } from "@/features/study/history";

export const metadata = { title: "Quiz history — edukate" };

export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data, error } = await supabase.from("quiz_attempts")
    .select("id, material_id, mode, correct, total, score_pct, created_at, materials(title, courses(code))")
    .eq("student_id", user.id).order("created_at", { ascending: false }).limit(200);
  if (error) throw new Error("Could not load your quiz history");
  const attempts: Attempt[] = data.map((a) => ({
    id: a.id, materialId: a.material_id, title: a.materials?.title ?? "Material", code: a.materials?.courses?.code ?? "",
    mode: a.mode, correct: a.correct, total: a.total, scorePct: a.score_pct, createdAt: a.created_at,
  }));
  return (
    <>
      <h1 className="mb-4 text-[34px] font-medium tracking-[-0.035em]">Quiz history</h1>
      <QuizHistory attempts={attempts} />
    </>
  );
}
