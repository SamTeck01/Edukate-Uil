import Link from "next/link";
import { FocusTile } from "@/features/focus/focus-tile";
import { redirect } from "next/navigation";
import {
  Analytics01Icon, ArrowUpRight01Icon, Calendar03Icon, Book02Icon, BookOpen02Icon, LibraryIcon, Search01Icon, SparklesIcon, UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { CountUp } from "@/components/ui/count-up";
import { createClient } from "@/lib/supabase/server";
import { COMMUNITY_IS_EXTERNAL, COMMUNITY_URL } from "@/lib/community";
import { courseSlug, partOfDay, timeAgo } from "@/lib/format";
import { goalPct } from "@/lib/study/focus";
import { ActiveAnnouncements } from "@/features/notifications/active-announcements";
import { getDashboard } from "@/features/dashboard/queries";
import { MATERIAL_TYPE, PROGRESS_LABEL } from "@/features/materials/labels";

export const metadata = { title: "Home — edukate" };

const card = "rounded-[24px] border border-white/90 bg-white shadow-card";
const TONES = ["bg-lavender text-lavender-fg", "bg-teal text-teal-fg", "bg-peach text-peach-fg", "bg-mint text-mint-fg"];

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/dashboard");

  const d = await getDashboard(user.id); // throws → error.tsx (readable message + retry)
  if (!d.profile.onboarded) redirect("/onboarding");

  const when = partOfDay();
  const p = d.profile;
  const pct = d.goal ? goalPct(d.goal.done, d.goal.target) : d.overall.pct;
  const overallLabel = d.overall.basis === "courses" ? `of your courses’ materials completed (${d.overall.done} of ${d.overall.total})` : "of started materials completed";

  return (
    <div data-wide>
      <h1 className="fade-in text-[36px] font-medium leading-[1.05] tracking-[-0.035em]">
        Ready to<br /><span className="font-normal text-grey-text">study</span> {when === "tonight" ? "tonight" : `this ${when}`}?
      </h1>
      <p className="mt-2 text-sm text-text-2">{[p.departments?.name, p.level && `${p.level} level`].filter(Boolean).join(" · ") || <Link href="/profile" className="underline">Add your department and level</Link>}</p>

      <div className="mt-4"><ActiveAnnouncements /></div>

      <div className="mt-[18px] flex gap-2">
        <Link href="/buhari" className={`${card} flex h-12 flex-1 items-center gap-2 !rounded-full !border-[#CFEFB4] px-4 font-semibold`}>
          <Icon icon={SparklesIcon} className="text-mint-fg" />Ask Buhari
        </Link>
        <Link href="/library" aria-label="Search library" className={`${card} flex size-12 items-center justify-center !rounded-full`}><Icon icon={Search01Icon} /></Link>
      </div>

      <div className="lg:grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-x-6">
      <div className="min-w-0">
      {/* Continue learning */}
      <Section title="Continue learning" more={d.continueLearning.length ? { href: "/my-learning", label: "View all" } : undefined}>
        {d.continueLearning.length === 0 ? (
          <Empty icon={BookOpen02Icon} text="Materials you open will appear here so you can pick up where you left off." action={{ href: "/library", label: "Browse library" }} />
        ) : (
          <div className="flex flex-col gap-2.5">
            {d.continueLearning.map((cl) => {
              const m = cl.materials!;
              const t = MATERIAL_TYPE[m.material_type];
              const prog = cl.pct || null;
              return (
                <div key={cl.material_id} className={`${card} p-4`}>
                  <div className="flex items-center gap-3">
                    <span className="flex h-14 w-[46px] shrink-0 items-center justify-center rounded-xl bg-surface-2"><Icon icon={t.icon} /></span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-text-2">{m.courses?.code} · {t.label}</p>
                      <p className="truncate font-semibold">{m.title}</p>
                      <p className="text-xs text-text-2">Opened {timeAgo(cl.last_accessed_at)}{cl.last_page ? ` · page ${cl.last_page}${m.page_count ? ` of ${m.page_count}` : ""}` : ""}</p>
                    </div>
                  </div>
                  {prog !== null && (
                    <div role="progressbar" aria-label={`${m.title} progress`} aria-valuenow={prog} aria-valuemin={0} aria-valuemax={100} className="mb-1.5 mt-3.5 h-1.5 rounded-md bg-mist">
                      <div className="bar-fill h-1.5 rounded-md bg-lime" style={{ width: `${prog}%` }} />
                    </div>
                  )}
                  <div className="flex justify-between text-xs text-text-2"><span>{PROGRESS_LABEL[cl.status]}</span>{prog !== null && <span>{prog}%</span>}</div>
                  <div className="mt-3.5 flex gap-2">
                    <Link href={`/materials/${m.id}`} className="flex h-[46px] flex-1 items-center justify-center rounded-full bg-ink font-semibold text-white">Continue</Link>
                    <Link href={`/materials/${m.id}?tab=summary`} className="flex h-[46px] items-center gap-1.5 rounded-full bg-lime-soft px-4 text-sm font-semibold text-[#2F5A20]"><Icon icon={SparklesIcon} size={16} />Summarise</Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Section>

      {/* My courses */}
      <Section title="My courses" more={{ href: "/profile/courses", label: d.courses.length ? "Edit" : "Add" }}>
        {d.courses.length === 0 ? (
          <Empty icon={Book02Icon} text="Add your courses to see their materials here." action={{ href: "/profile/courses", label: "Add courses" }} />
        ) : (
          <ul className="-mr-[18px] flex gap-2.5 overflow-x-auto pb-2 pr-[18px] [scrollbar-width:none]">
            {d.courses.map((c, i) => (
              <li key={c.id} className="rise shrink-0" style={{ "--i": i } as React.CSSProperties}>
                <Link href={`/courses/${courseSlug(c.code)}`} className={`${card} lift flex h-full w-[142px] flex-col !rounded-[22px] p-3.5`}>
                  <span className={`flex size-10 items-center justify-center rounded-full ${TONES[i % TONES.length]}`}><Icon icon={Book02Icon} /></span>
                  <span className="mt-3 text-[15px] font-bold">{c.code}</span>
                  <span className="text-xs leading-[1.3] text-text-2">{c.title}</span>
                  <span className="mt-auto pt-2.5 text-xs font-semibold text-mint-fg">{c.total ? `${c.done} of ${c.total} done` : "No materials yet"}</span>
                  {c.total > 0 && <span aria-hidden="true" className="mt-1.5 h-1 overflow-hidden rounded-full bg-mist"><span className="block h-full origin-left rounded-full bg-lime" style={{ transform: `scaleX(${c.pct / 100})` }} /></span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <section aria-label="Exam and focus" className="mt-4 grid grid-cols-2 gap-2.5">
        {d.exam ? (
          <Link href="/exams" data-testid="exam-tile" className={`${card} block !rounded-[22px] p-3.5`}>
            <span className="flex items-center justify-between"><span className="flex size-9 items-center justify-center rounded-full bg-[#FDECEC] text-[#C2453F]"><Icon icon={Calendar03Icon} size={18} /></span><span className="rounded-full bg-[#FDECEC] px-2 py-1 text-[11px] font-semibold text-[#C2453F]">Exam</span></span>
            <p className="mt-3 text-[28px] font-semibold leading-none tracking-[-0.03em]">{d.exam.days === 0 ? "Today" : <><CountUp value={d.exam.days} /> <span className="text-sm font-medium text-grey-text">{d.exam.days === 1 ? "day" : "days"}</span></>}</p>
            <p className="mt-1 truncate text-xs text-text-2">{d.exam.code} · {d.exam.title}</p>
          </Link>
        ) : (
          <Link href="/exams" data-testid="exam-tile" className={`${card} block !rounded-[22px] p-3.5`}>
            <span className="flex items-center justify-between"><span className="flex size-9 items-center justify-center rounded-full bg-[#FDECEC] text-[#C2453F]"><Icon icon={Calendar03Icon} size={18} /></span><span className="rounded-full bg-[#FDECEC] px-2 py-1 text-[11px] font-semibold text-[#C2453F]">Exam</span></span>
            <p className="mt-3 text-base font-semibold leading-tight">Add your exam dates</p>
            <p className="mt-1 text-xs text-text-2">See days left on your dashboard</p>
          </Link>
        )}
        <FocusTile defaultMs={d.focusMinutes * 60_000} />
      </section>

      {d.flashcardsDue.count > 0 && d.flashcardsDue.materialId && (
        <Link href={`/flashcards/${d.flashcardsDue.materialId}`} className={`${card} mt-4 flex min-h-14 items-center justify-between p-4 font-semibold`}>
          <span>{d.flashcardsDue.count} flashcard{d.flashcardsDue.count > 1 ? "s" : ""} due today</span><span className="text-success">Review</span>
        </Link>
      )}

      </div>
      <div className="min-w-0">
      {/* Progress */}
      <Section title="Your progress">
        <div className={`${card} p-[18px]`}>
          {d.stats.started === 0 && !d.goal && d.overall.total === 0 ? (
            <p className="flex items-center gap-3 text-sm text-text-2"><span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-mint text-mint-fg"><Icon icon={Analytics01Icon} /></span>Your progress starts when you open your first material.</p>
          ) : (
            <div className="relative mx-auto h-[116px] w-[220px] overflow-hidden" role="img" aria-label={d.goal ? `${pct}% of your weekly goal: ${d.goal.done} of ${d.goal.target} materials` : `${pct}% ${overallLabel}`}>
              <div className="gauge size-[220px] rounded-full" style={{ "--sweep": `${pct * 1.8}deg` } as React.CSSProperties} />
              <div className="absolute left-[18px] top-[18px] size-[184px] rounded-full bg-white" />
              <div className="absolute inset-x-0 bottom-1 text-center">
                <p className="text-[38px] font-semibold leading-none tracking-[-0.03em]"><CountUp value={pct} suffix="%" /></p>
                <p className="mt-0.5 text-xs text-text-2">{d.goal ? `of weekly goal: ${d.goal.target} material${d.goal.target === 1 ? "" : "s"}` : d.overall.basis === "courses" ? `${d.overall.done} of ${d.overall.total} course materials` : "of started materials completed"}</p>
              </div>
            </div>
          )}
          <dl className="mt-4 grid grid-cols-3 text-center">
            <Stat label="Completed" value={<CountUp value={d.stats.completed} />} />
            <Stat label="Quizzes taken" value={<CountUp value={d.stats.quizzesTaken} />} divided />
            <Stat label="Avg. score" value={d.stats.averageScore === null ? "—" : <CountUp value={d.stats.averageScore} suffix="%" />} />
          </dl>
        </div>
      </Section>

      {/* New materials */}
      <Section title="New in your courses" more={d.newMaterials.length ? { href: "/library", label: "View all" } : undefined}>
        {d.newMaterials.length === 0 ? (
          <Empty icon={LibraryIcon} text={d.courses.length ? "No new materials in your courses yet." : "New materials from your courses will show here."} action={{ href: "/library", label: "Browse library" }} />
        ) : (
          <ul className="flex flex-col gap-2">
            {d.newMaterials.map((m, i) => {
              const t = MATERIAL_TYPE[m.material_type as keyof typeof MATERIAL_TYPE];
              return (
                <li key={m.id} className="rise" style={{ "--i": i } as React.CSSProperties}>
                  <Link href={`/materials/${m.id}`} className={`${card} lift flex items-center gap-3 !rounded-[20px] p-3`}>
                    <span className={`flex size-[42px] shrink-0 items-center justify-center rounded-full ${t.tone}`}><Icon icon={t.icon} /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{m.title}</span><span className="block text-xs text-text-2">{m.courses?.code} · {t.label} · {timeAgo(m.created_at)}</span></span>
                    <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-full border border-line"><Icon icon={ArrowUpRight01Icon} size={15} className="nudge" /></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <a href={COMMUNITY_URL} {...(COMMUNITY_IS_EXTERNAL ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className="lift mt-[22px] flex items-center gap-3 rounded-[22px] border border-sage-3 bg-[linear-gradient(150deg,#DDF9C3,#ABEB71)] p-3.5">
        <span className="flex size-[42px] items-center justify-center rounded-full bg-[#2F5A20] text-white"><Icon icon={UserGroupIcon} /></span>
        <span className="flex-1"><span className="block font-bold">Edukate community</span><span className="block text-xs text-[#3B5A2C]">Ask coursemates, get updates</span></span>
        <span aria-hidden="true" className="flex size-[34px] items-center justify-center rounded-full bg-white"><Icon icon={ArrowUpRight01Icon} size={16} className="nudge" /></span>
      </a>
      </div>
      </div>
    </div>
  );
}

function Section({ title, more, children }: { title: string; more?: { href: string; label: string }; children: React.ReactNode }) {
  return (
    <section className="mt-[22px]">
      <div className="mb-2.5 flex items-baseline justify-between">
        <h2 className="text-lg font-semibold">{title}</h2>
        {more && <Link href={more.href} className="-my-3 inline-flex min-h-11 items-center text-[13px] text-text-2">{more.label}</Link>}
      </div>
      {children}
    </section>
  );
}

function Empty({ icon, text, action }: { icon: typeof Book02Icon; text: string; action: { href: string; label: string } }) {
  return (
    <div className={`${card} flex items-center gap-3 p-4`}>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-mint text-mint-fg"><Icon icon={icon} /></span>
      <p className="flex-1 text-sm text-text-2">{text}</p>
      <Link href={action.href} className="flex h-11 shrink-0 items-center rounded-full bg-ink px-4 text-sm font-semibold text-white">{action.label}</Link>
    </div>
  );
}

function Stat({ label, value, divided }: { label: string; value: React.ReactNode; divided?: boolean }) {
  return (
    <div className={divided ? "border-x border-[#EDF1F3]" : undefined}>
      <dd className="text-[22px] font-semibold">{value}</dd>
      <dt className="text-xs text-text-2">{label}</dt>
    </div>
  );
}
