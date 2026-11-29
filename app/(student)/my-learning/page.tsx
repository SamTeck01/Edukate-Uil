import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Analytics01Icon, ArrowRight01Icon, BookOpen02Icon, CheckmarkCircle02Icon, FlashIcon, HelpCircleIcon, Idea01Icon, PencilEdit02Icon, Timer02Icon, Upload04Icon, ViewIcon,
} from "@hugeicons/core-free-icons";
import { CountUp } from "@/components/ui/count-up";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icon";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/format";
import { getMyLearning } from "@/features/my-learning/queries";

export const metadata = { title: "My Learning — edukate" };

const card = "rounded-[20px] border border-white/90 bg-white shadow-card";
const REV_ICON = { flashcards: [FlashIcon, "bg-peach text-peach-fg"], quiz: [HelpCircleIcon, "bg-danger-soft text-danger"], material: [BookOpen02Icon, "bg-lavender text-lavender-fg"] } as const;
const EVENT: Record<string, { icon: typeof ViewIcon; tone: string }> = {
  material_opened: { icon: ViewIcon, tone: "bg-surface-2 text-text-3" },
  material_completed: { icon: CheckmarkCircle02Icon, tone: "bg-mint text-mint-fg" },
  quiz_submitted: { icon: HelpCircleIcon, tone: "bg-teal text-teal-fg" },
  flashcards_reviewed: { icon: FlashIcon, tone: "bg-peach text-peach-fg" },
  upload_submitted: { icon: Upload04Icon, tone: "bg-lavender text-lavender-fg" },
  upload_approved: { icon: PencilEdit02Icon, tone: "bg-mint text-mint-fg" },
  focus_completed: { icon: Timer02Icon, tone: "bg-teal text-teal-fg" },
};

type Ev = Awaited<ReturnType<typeof getMyLearning>>["events"][number];
function describe(e: Ev): { text: string; href: string | null } {
  const t = e.material?.title ?? "a material";
  const meta = (e.meta ?? {}) as { attempt_id?: string; correct?: number | null; total?: number | null };
  switch (e.type) {
    case "material_opened": return { text: `Opened ${t}`, href: e.ref_id && `/materials/${e.ref_id}` };
    case "material_completed": return { text: `Completed ${t}`, href: e.ref_id && `/materials/${e.ref_id}` };
    case "quiz_submitted": return {
      text: meta.total ? `Scored ${meta.correct}/${meta.total} on the ${t} quiz` : `Took the ${t} quiz`,
      href: e.ref_id && meta.attempt_id ? `/quiz/${e.ref_id}/results/${meta.attempt_id}` : null,
    };
    case "flashcards_reviewed": return { text: `Reviewed flashcards for ${t}`, href: e.ref_id && `/flashcards/${e.ref_id}` };
    case "focus_completed": return { text: `Focused for ${(e.meta as { minutes?: number } | null)?.minutes ?? ""} minutes`, href: "/focus" };
    case "upload_submitted": return { text: `Submitted ${t}`, href: "/my-uploads" };
    default: return { text: `${t} was approved`, href: e.ref_id && `/materials/${e.ref_id}` };
  }
}

export default async function MyLearningPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/my-learning");
  const d = await getMyLearning(user.id); // throws → error.tsx (message + retry)
  const s = d.stats;
  const stats = [
    { label: "Materials completed", value: s.completed, tone: "bg-mint text-mint-fg", icon: CheckmarkCircle02Icon, id: "completed" },
    { label: "In progress", value: s.inProgress, tone: "bg-lavender text-lavender-fg", icon: BookOpen02Icon, id: "in-progress" },
    { label: "Quizzes completed", value: s.quizzes, tone: "bg-teal text-teal-fg", icon: HelpCircleIcon, id: "quizzes" },
    { label: "Flashcards due", value: s.flashcardsDue, tone: "bg-peach text-peach-fg", icon: FlashIcon, id: "due" },
  ];

  return (
    <>
      <h1 className="fade-in text-[34px] font-medium tracking-[-0.035em]">My Learning</h1>

      <div className="mt-4 grid grid-cols-2 gap-2.5" data-testid="stats">
        {stats.map((x, i) => (
          <div key={x.id} data-stat={x.id} className={`${card} rise p-3.5`} style={{ "--i": i } as React.CSSProperties}>
            <span className={`flex size-9 items-center justify-center rounded-full ${x.tone}`}><Icon icon={x.icon} size={18} /></span>
            <p className="mt-2.5 text-[28px] font-semibold leading-none tracking-[-0.03em]"><CountUp value={x.value} /></p>
            <p className="mt-0.5 text-xs text-grey-text">{x.label}</p>
          </div>
        ))}
        <div className="rise col-span-2 flex items-center justify-between rounded-[20px] bg-ink p-3.5 text-white" data-stat="average" style={{ "--i": 4 } as React.CSSProperties}>
          <div>
            <p className="text-[28px] font-semibold leading-none tracking-[-0.03em]">{s.average === null ? "—" : <CountUp value={s.average} suffix="%" />}</p>
            <p className="mt-0.5 text-xs text-[#B9C1BB]">Average quiz score</p>
          </div>
          {s.quizzes === 0 && <Link href="/library" className="text-sm font-semibold text-lime">Take a quiz</Link>}
        </div>
      </div>

      <section className="mt-6" aria-labelledby="rev">
        <div className="mb-2.5 flex items-baseline justify-between">
          <h2 id="rev" className="text-lg font-semibold">Needs revision</h2>
          {d.revision.length > 0 && <span className="rounded-full bg-peach px-2.5 py-0.5 text-xs font-bold text-peach-fg">{d.revision.length} item{d.revision.length > 1 ? "s" : ""}</span>}
        </div>
        {d.revision.length === 0 ? (
          <EmptyState icon={Idea01Icon} title="Nothing to revise yet" description="Missed quiz questions, due flashcards and unfinished materials will show up here." action={{ label: "Browse library", href: "/library" }} />
        ) : (
          <ul className={`${card} !rounded-[22px] px-3.5 py-1`} data-testid="revision">
            {d.revision.map((r) => {
              const [ic, tone] = REV_ICON[r.kind];
              return (
                <li key={r.key} className="border-b border-line last:border-0">
                  <Link href={r.href} className="flex min-h-[56px] items-center gap-3 py-2.5">
                    <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${tone}`}><Icon icon={ic} size={18} /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{r.title}</span><span className="block truncate text-xs text-grey-text">{r.sub}</span></span>
                    <span className="flex h-8 shrink-0 items-center rounded-full bg-ink px-3 text-xs font-semibold text-white">{r.action}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="mt-6" aria-labelledby="cont">
        <h2 id="cont" className="mb-2.5 text-lg font-semibold">Continue where you left off</h2>
        {d.inProgress.length === 0 ? (
          <EmptyState icon={BookOpen02Icon} title="Nothing in progress" description="Open a material and it will appear here so you can pick up again." action={{ label: "Browse library", href: "/library" }} />
        ) : (
          <div className="flex flex-col gap-2">
            {d.inProgress.map((p, pi) => {
              const m = p.materials!;
              const pct = m.page_count && p.last_page ? Math.min(100, Math.round((p.last_page / m.page_count) * 100)) : 0;
              return (
                <Link key={p.material_id} href={`/materials/${p.material_id}`} className={`${card} flex min-h-[56px] items-center gap-3 p-3.5`}>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs text-grey-text">{m.courses?.code} · {p.status === "opened" ? "Opened" : "In progress"}</span>
                    <span className="block truncate font-semibold">{m.title}</span>
                    <span className="mt-2 block h-1.5 rounded-full bg-mist"><span className="bar-fill block h-1.5 rounded-full bg-lime" style={{ width: `${pct}%`, animationDelay: `${120 + pi * 60}ms` }} /></span>
                  </span>
                  <span className="flex h-9 items-center gap-1 rounded-full bg-ink px-3.5 text-sm font-semibold text-white">Continue<Icon icon={ArrowRight01Icon} size={16} /></span>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section className="mt-6" aria-labelledby="by">
        <h2 id="by" className="mb-2.5 text-lg font-semibold">By course</h2>
        {d.courses.length === 0 ? (
          <EmptyState icon={Analytics01Icon} title="No courses selected" description="Add your courses to track progress for each one." action={{ label: "Choose courses", href: "/profile" }} />
        ) : (
          <div className="flex flex-col gap-2" data-testid="courses">
            {d.courses.map((c, i) => {
              const pct = c.total ? Math.min(100, Math.round((c.done / c.total) * 100)) : 0;
              return (
                <Link key={c.id} href={`/courses/${c.code.replace(/\s+/g, "").toUpperCase()}`} data-course={c.code} className={`${card} block p-3.5`}>
                  <span className="flex items-baseline justify-between"><span className="font-bold">{c.code} <span className="text-[13px] font-medium text-grey-text">{c.title}</span></span><span className="text-[13px] font-semibold" data-count>{c.done}/{c.total}</span></span>
                  <span className="mt-2 block h-1.5 rounded-full bg-mist" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${c.code} progress`}>
                    <span className="bar-fill block h-1.5 rounded-full bg-lime" data-pct={pct} style={{ width: `${pct}%`, animationDelay: `${120 + i * 60}ms` }} />
                  </span>
                  <span className="mt-2 block text-xs text-grey-text">{c.studied} studied · {c.lastQuiz === null ? "No quiz yet" : `Last quiz ${c.lastQuiz}%`}</span>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section className="mt-6" aria-labelledby="act">
        <h2 id="act" className="mb-3 text-lg font-semibold">Recent activity</h2>
        {d.events.length === 0 ? (
          <EmptyState icon={Analytics01Icon} title="No activity yet" description="Open a material, take a quiz or review flashcards and your activity will build up here." action={{ label: "Find a course", href: "/library" }} />
        ) : (
          <ol className={`${card} relative !rounded-[22px] px-4 pb-1 pt-4`} data-testid="activity">
            <span aria-hidden className="tl-line absolute bottom-6 left-[31px] top-8 w-0.5 bg-line" />
            {d.events.map((e, i) => {
              const v = EVENT[e.type] ?? EVENT.material_opened;
              const x = describe(e);
              const body = (
                <>
                  <span className="block text-sm font-semibold">{x.text}</span>
                  <span className="block text-xs text-grey-text">{e.material?.code ? `${e.material.code} · ` : ""}{timeAgo(e.created_at)}</span>
                </>
              );
              return (
                <li key={e.id} data-event={e.type} className="rise relative flex gap-3 pb-4" style={{ "--i": i + 2 } as React.CSSProperties}>
                  <span className={`relative flex size-8 shrink-0 items-center justify-center rounded-full ${v.tone}`}><Icon icon={v.icon} size={15} /></span>
                  {x.href ? <Link href={x.href} className="min-w-0 flex-1">{body}</Link> : <div className="min-w-0 flex-1">{body}</div>}
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </>
  );
}
