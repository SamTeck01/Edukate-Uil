"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { submitQuiz } from "./actions";
import { QUIZ_MODES, pickQuestions, type QuizMode } from "@/lib/study/quiz";

export type QuizQuestion = { id: string; question: string; options: string[] };

export function QuizRunner({ materialId, label, questions }: { materialId: string; label: string; questions: QuizQuestion[] }) {
  const router = useRouter();
  const [mode, setMode] = useState<QuizMode>(questions.length >= QUIZ_MODES.standard ? "standard" : "short");
  const [set, setSet] = useState<QuizQuestion[] | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [i, setI] = useState(0);
  const [dir, setDir] = useState<"next" | "prev">("next");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!set) {
    return (
      <div className="rounded-[24px] bg-white p-6 shadow-card">
        <h2 className="text-xl font-semibold">{label} quiz</h2>
        <p className="mt-1 text-sm text-text-2">Multiple choice, made from this material. Pick a length.</p>
        <div className="mt-4 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Quiz length">
          {(Object.keys(QUIZ_MODES) as QuizMode[]).map((m) => {
            const n = Math.min(QUIZ_MODES[m], questions.length);
            return (
              <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)}
                className={`min-h-16 rounded-2xl border-2 p-3 text-left font-semibold ${mode === m ? "border-ink bg-lime-soft" : "border-transparent bg-mist"}`}>
                {m === "short" ? "Short" : "Standard"}<span className="block text-xs font-medium text-text-2">{n} questions</span>
              </button>
            );
          })}
        </div>
        <Button className="mt-5 w-full" onClick={() => { setSet(pickQuestions(questions, QUIZ_MODES[mode])); setAnswers({}); setI(0); }}>Start quiz</Button>
      </div>
    );
  }

  const q = set[i];
  const unanswered = set.filter((x) => answers[x.id] === undefined);
  const go = (n: number) => { setDir(n > i ? "next" : "prev"); setI(n); };

  async function submit() {
    setBusy(true);
    const r = await submitQuiz({ materialId, mode, answers: set!.map((x) => ({ questionId: x.id, chosen: answers[x.id] ?? null })) });
    if (r.ok) router.push(`/quiz/${materialId}/results/${r.attemptId}`);
    else { toast.error(r.error); setBusy(false); setConfirm(false); }
  }

  return (
    <div>
      <p className="text-sm font-semibold">Question {i + 1} of {set.length}</p>
      <div key={q.id} className={`mt-3 rounded-[24px] bg-white p-5 shadow-card ${dir === "next" ? "animate-[q-next_260ms_var(--ease-out,ease-out)]" : "animate-[q-prev_180ms_ease-out]"} motion-reduce:animate-none`}>
        <h2 className="text-lg font-semibold leading-snug">{q.question}</h2>
        <p className="mt-1 text-xs text-text-2">Choose one answer</p>
        <div className="mt-3 flex flex-col gap-2" role="radiogroup" aria-label="Answer options">
          {q.options.map((o, k) => {
            const on = answers[q.id] === k;
            return (
              <button key={k} type="button" role="radio" aria-checked={on} onClick={() => setAnswers((a) => ({ ...a, [q.id]: k }))}
                className={`flex min-h-12 items-center gap-3 rounded-2xl border-2 px-3.5 py-2.5 text-left text-[15px] transition-colors duration-150 ${on ? "border-ink bg-lime-soft" : "border-transparent bg-mist"}`}>
                <span className={`flex size-5 shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-bold ${on ? "border-ink bg-ink text-white" : "border-text-2/50"}`}>{on && <svg viewBox="0 0 12 12" className="draw size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.5 6.5 5 9l4.5-5.5" /></svg>}</span>{o}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-2" aria-label="Questions">
        {set.map((x, k) => (
          <button key={x.id} type="button" onClick={() => go(k)} aria-label={`Question ${k + 1}${answers[x.id] === undefined ? ", unanswered" : ", answered"}`} aria-current={k === i}
            className={`size-11 rounded-full text-sm font-semibold transition-colors duration-150 ${k === i ? "bg-ink text-white" : answers[x.id] !== undefined ? "bg-lime-soft" : "bg-white"}`}>{k + 1}</button>
        ))}
      </div>
      <p className="mt-2 text-center text-xs text-text-2">{unanswered.length ? `${unanswered.length} unanswered` : "All answered"}</p>

      <div className="mt-4 flex gap-2">
        <Button variant="white" className="flex-1" disabled={i === 0} onClick={() => go(i - 1)}>Previous</Button>
        {i < set.length - 1
          ? <Button className="flex-1" onClick={() => go(i + 1)}>Next question</Button>
          : <Button className="flex-1" onClick={() => setConfirm(true)}>Submit</Button>}
      </div>
      {i < set.length - 1 && <button type="button" onClick={() => setConfirm(true)} className="mt-3 flex h-11 w-full items-center justify-center text-sm font-semibold text-success">Submit quiz</button>}

      {confirm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 backdrop-blur-[2px] fade-in sm:items-center" role="dialog" aria-modal="true" aria-label="Submit quiz">
          <div className="w-full max-w-md animate-[sheet-up_260ms_ease-out] rounded-t-[28px] bg-white p-6 sm:rounded-[28px] motion-reduce:animate-none">
            <h2 className="text-lg font-semibold">Submit your quiz?</h2>
            <p className="mt-1 text-sm text-text-2">{unanswered.length ? `You have ${unanswered.length} unanswered question${unanswered.length > 1 ? "s" : ""} (${unanswered.map((x) => set.indexOf(x) + 1).join(", ")}). They will count as incorrect.` : "You can’t change answers after submitting."}</p>
            <div className="mt-5 flex gap-2">
              <Button variant="white" className="flex-1" disabled={busy} onClick={() => { setConfirm(false); if (unanswered.length) go(set.indexOf(unanswered[0])); }}>{unanswered.length ? "Review unanswered" : "Keep going"}</Button>
              <Button className="flex-1" loading={busy} loadingLabel="Submitting" onClick={() => void submit()}>Submit</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
