"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Analytics01Icon } from "@hugeicons/core-free-icons";
import { EmptyState } from "@/components/ui/empty-state";
import { timeAgo } from "@/lib/format";

export type Attempt = { id: string; materialId: string; title: string; code: string; mode: string; correct: number; total: number; scorePct: number; createdAt: string };
const card = "rounded-[22px] border border-white/90 bg-white shadow-card";

export function QuizHistory({ attempts }: { attempts: Attempt[] }) {
  const [course, setCourse] = useState("all");
  const codes = useMemo(() => [...new Set(attempts.map((a) => a.code))].sort(), [attempts]);
  const shown = useMemo(() => attempts.filter((a) => course === "all" || a.code === course), [attempts, course]);

  const perMaterial = useMemo(() => {
    const m = new Map<string, Attempt[]>();
    for (const a of shown) m.set(a.materialId, [...(m.get(a.materialId) ?? []), a]); // newest first
    return [...m.values()].map((list) => ({
      first: list[0], count: list.length, best: Math.max(...list.map((x) => x.scorePct)),
      delta: list.length > 1 ? list[0].scorePct - list[1].scorePct : null,
    }));
  }, [shown]);

  if (attempts.length === 0)
    return <EmptyState icon={Analytics01Icon} title="No quizzes taken yet" description="Take a quiz on any material and every attempt is saved here so you can revise from it." action={{ label: "Find a material", href: "/library" }} />;

  const chrono = [...shown].reverse().slice(-10);
  const pts = chrono.map((a, i) => `${chrono.length === 1 ? 50 : (i / (chrono.length - 1)) * 100},${40 - (a.scorePct / 100) * 36}`).join(" ");

  return (
    <div className="space-y-5">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Filter by course">
        {["all", ...codes].map((c) => (
          <button key={c} type="button" onClick={() => setCourse(c)} aria-pressed={course === c}
            className={`h-11 shrink-0 rounded-full px-4 text-sm font-semibold ${course === c ? "bg-ink text-white" : "bg-white text-ink shadow-card"}`}>{c === "all" ? "All courses" : c}</button>
        ))}
      </div>

      <section className={`${card} p-4`} aria-label="Score trend">
        <h2 className="text-lg font-semibold">Score trend</h2>
        {chrono.length > 1 ? (
          <svg viewBox="0 0 100 44" className="mt-2 h-20 w-full" role="img" aria-label={`Scores over your last ${chrono.length} attempts`}>
            <polyline points={pts} fill="none" stroke="var(--ink)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          </svg>
        ) : <p className="mt-1 text-sm text-text-2">Take this quiz again to see a trend.</p>}
        <p className="mt-1 text-xs text-text-2">{shown.length} attempt{shown.length === 1 ? "" : "s"} · latest {shown[0].scorePct}%</p>
      </section>

      <section aria-label="By material">
        <h2 className="mb-2 px-1 text-lg font-semibold">By material</h2>
        <ul className="space-y-2">{perMaterial.map((p) => (
          <li key={p.first.materialId} className={`${card} px-4 py-3`}>
            <p className="truncate text-sm font-semibold">{p.first.title}</p>
            <p className="text-xs text-text-2">{p.first.code} · {p.count} attempt{p.count === 1 ? "" : "s"} · best {p.best}% · latest {p.first.scorePct}%{p.delta !== null && ` · ${p.delta >= 0 ? "up" : "down"} ${Math.abs(p.delta)}% on the previous`}</p>
          </li>))}</ul>
      </section>

      <section aria-label="All attempts">
        <h2 className="mb-2 px-1 text-lg font-semibold">All attempts</h2>
        <ul className="space-y-2">{shown.map((a) => (
          <li key={a.id}>
            <Link href={`/quiz/${a.materialId}/results/${a.id}`} className={`${card} flex min-h-14 items-center gap-3 px-4 py-2 active:scale-[0.99]`}>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{a.title}</span>
                <span className="block truncate text-xs text-text-2">{a.code} · {a.mode} · {timeAgo(a.createdAt)}</span></span>
              <span className="text-right"><span className="block text-sm font-semibold">{a.correct}/{a.total}</span><span className="block text-xs text-text-2">{a.scorePct}%</span></span>
            </Link>
          </li>))}</ul>
      </section>
    </div>
  );
}
