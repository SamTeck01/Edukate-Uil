import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { CountUp } from "@/components/ui/count-up";
import { createClient } from "@/lib/supabase/server";
import { headline } from "@/lib/study/quiz";

export const metadata = { title: "Quiz results — edukate" };
const R = 52;
const LEN = 2 * Math.PI * R;

export default async function ResultsPage({ params }: { params: Promise<{ materialId: string; attemptId: string }> }) {
  const p = await params;
  const ids = z.object({ materialId: z.string().uuid(), attemptId: z.string().uuid() }).safeParse(p);
  if (!ids.success) notFound();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/quiz/${ids.data.materialId}/results/${ids.data.attemptId}`);

  // RLS: own attempts only.
  const { data: a } = await supabase.from("quiz_attempts").select("id, material_id, mode, total, correct, score_pct, materials(title, courses(code))").eq("id", ids.data.attemptId).eq("material_id", ids.data.materialId).maybeSingle();
  if (!a) notFound();
  const [{ data: ans, error }, { data: keyRows, error: keyErr }] = await Promise.all([
    supabase.from("quiz_attempt_answers").select("question_id, position, chosen_index, is_correct, quiz_questions(question, options, topic, page)").eq("attempt_id", a.id).order("position"),
    supabase.rpc("quiz_answer_key", { p_attempt: a.id }), // answers + explanations only for the student's own submitted attempt
  ]);
  if (error || keyErr) throw new Error("Could not load your results");
  const key = new Map((keyRows ?? []).map((k) => [k.question_id, k]));
  const rows = (ans ?? []).flatMap((r) => (r.quiz_questions ? [{ ...r, q: { ...r.quiz_questions, correct_index: key.get(r.question_id)?.correct_index ?? -1, explanation: key.get(r.question_id)?.explanation ?? "" }, options: r.quiz_questions.options as string[] }] : []));
  const wrong = rows.filter((r) => !r.is_correct);
  const topics = new Map<string, number | null>();
  for (const r of wrong) if (!topics.has(r.q.topic)) topics.set(r.q.topic, r.q.page);
  const mat = a.materials;

  return (
    <div>
      <p className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-success"><Icon icon={CheckmarkCircle02Icon} size={18} />Saved to quiz history</p>
      <div className="flex flex-col items-center rounded-[24px] bg-white p-6 text-center shadow-card">
        <div className="relative size-36">
          <svg viewBox="0 0 120 120" className="size-full -rotate-90" role="img" aria-label={`Score ${a.score_pct} percent`}>
            <circle cx="60" cy="60" r={R} fill="none" stroke="var(--mist)" strokeWidth="10" />
            <circle cx="60" cy="60" r={R} fill="none" stroke="var(--lime)" strokeWidth="10" strokeLinecap="round" strokeDasharray={LEN}
              strokeDashoffset={LEN * (1 - a.score_pct / 100)} style={{ ["--ring-len" as string]: LEN }} className="animate-[ring-sweep_900ms_var(--ease-out,ease-out)] motion-reduce:animate-none" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-3xl font-semibold"><CountUp value={a.correct} duration={0.9} /></span><span className="text-sm text-text-2">/{a.total}</span></div>
        </div>
        <p className="mt-3 text-2xl font-semibold" data-testid="pct">{a.score_pct}%</p>
        <h1 className="fade-in mt-1 text-lg font-semibold [animation-delay:700ms]">{headline(a.score_pct)}</h1>
        <p className="text-sm text-text-2">{wrong.length ? `${wrong.length} to revisit.` : "Nothing to revisit."}</p>
        <p className="mt-1 text-xs text-text-2">{mat?.courses?.code} · {mat?.title} · {a.mode === "short" ? "Short" : "Standard"}</p>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <div className="rise rounded-2xl bg-mint p-3" style={{ "--i": 0 } as React.CSSProperties}><p className="text-2xl font-semibold text-success">{a.correct}</p>Correct</div>
        <div className="rise rounded-2xl bg-danger-soft p-3" style={{ "--i": 1 } as React.CSSProperties}><p className="text-2xl font-semibold text-danger">{a.total - a.correct}</p>Incorrect</div>
      </div>

      {topics.size > 0 && (
        <section className="mt-5">
          <h2 className="mb-2 font-semibold">Topics to revisit</h2>
          <div className="flex flex-wrap gap-2">
            {[...topics].map(([t, pg]) => (
              <Link key={t} href={`/materials/${a.material_id}${pg ? `?page=${pg}` : ""}`} className="inline-flex min-h-11 items-center rounded-full bg-white px-3.5 text-sm font-semibold shadow-card">{t}{pg ? ` · p. ${pg}` : ""}</Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-5">
        <h2 className="mb-2 font-semibold">Review answers</h2>
        <ul className="flex flex-col gap-2">
          {rows.map((r, i) => (
            <li key={r.position} className="rise rounded-2xl bg-white p-4 shadow-card" style={{ "--i": i + 2 } as React.CSSProperties}>
              <p className={`text-xs font-semibold ${r.is_correct ? "text-success" : "text-danger"}`}>Question {r.position + 1} · {r.is_correct ? "correct" : r.chosen_index === null ? "unanswered" : "incorrect"}{r.q.page ? ` · p. ${r.q.page}` : ""}</p>
              <p className="mt-1 font-semibold">{r.q.question}</p>
              {!r.is_correct && <p className="shake mt-2 rounded-xl bg-danger-soft px-3 py-2 text-sm [animation-delay:500ms]">Your answer: {r.chosen_index === null ? "—" : r.options[r.chosen_index]}</p>}
              <p className="mt-1.5 rounded-xl bg-mint px-3 py-2 text-sm">Correct: {r.options[r.q.correct_index]}</p>
              <p className="mt-2 text-sm text-text-2"><b className="text-ink">Why:</b> {r.q.explanation}</p>
              {r.q.page && <Link href={`/materials/${a.material_id}?page=${r.q.page}`} className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-success">Open p. {r.q.page}</Link>}
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-6 flex flex-col gap-2">
        <Link href={`/quiz/${a.material_id}`} className="btn-lime inline-flex h-14 items-center justify-center rounded-full px-7 font-semibold text-ink">Retake quiz</Link>
        <Link href={`/materials/${a.material_id}`} className="inline-flex h-14 items-center justify-center rounded-full bg-white px-7 font-semibold shadow-card">Review material</Link>
      </div>
    </div>
  );
}
