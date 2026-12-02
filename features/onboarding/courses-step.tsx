"use client";
import { useMemo, useState, useTransition } from "react";
import { Book02Icon, Search01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";
import { saveCourses } from "./actions";

export type CourseChoice = { id: string; code: string; title: string; level?: number; dept?: string; suggested?: boolean };
type Course = CourseChoice;
const TONES = ["bg-lavender text-lavender-fg", "bg-teal text-teal-fg", "bg-peach text-peach-fg", "bg-mint text-mint-fg"];

export function CoursesStep({ courses, initial, from = "onboarding" }: { courses: Course[]; initial: string[]; from?: "onboarding" | "profile" }) {
  const [selected, setSelected] = useState<Set<string>>(new Set(initial));
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const [showAll, setShowAll] = useState(false);
  const hasSuggested = courses.some((c) => c.suggested);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/\s+/g, "");
    if (q) return courses.filter((c) => c.code.toLowerCase().replace(/\s+/g, "").includes(q) || c.title.toLowerCase().includes(query.trim().toLowerCase()) || (c.dept ?? "").toLowerCase().includes(query.trim().toLowerCase()));
    // Default: courses for your department + level, plus anything you've already picked. Everything else is one tap away.
    if (showAll || !hasSuggested) return courses;
    return courses.filter((c) => c.suggested || initial.includes(c.id));
  }, [courses, query, showAll, hasSuggested, initial]);

  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const submit = () => start(async () => {
    setError(null);
    const res = await saveCourses([...selected], from);
    if (res?.status === "error") setError(res.formError);
  });

  if (courses.length === 0) {
    return (
      <div className="mt-6">
        <EmptyState icon={Book02Icon} title="No courses listed yet" description="Courses haven’t been added to Edukate yet. You can still browse the library, and add courses here once they’re listed." />
        <Button type="button" onClick={submit} loading={pending} loadingLabel="Saving" className="mt-6 w-full">Continue</Button>
      </div>
    );
  }

  const n = selected.size;
  return (
    <>
      <div className="mt-4 flex h-[50px] items-center gap-2.5 rounded-full border-[1.5px] border-white bg-white px-4 shadow-field focus-within:border-sage-3">
        <Icon icon={Search01Icon} size={19} className="text-grey-text" />
        <input type="search" aria-label="Search courses" placeholder="Search any course: code, title or department" value={query} onChange={(e) => setQuery(e.target.value)}
          className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-grey-text" />
      </div>
      <fieldset className={from === "profile" ? "mt-3.5" : "mt-3.5 pb-32"}>
        <legend className="sr-only">Courses</legend>
        <div className="flex flex-col gap-2">
          {shown.map((c, i) => {
            const on = selected.has(c.id);
            return (
              <label key={c.id} style={{ "--i": i } as React.CSSProperties} className={cn("rise flex cursor-pointer items-center gap-3 rounded-[20px] border-[1.5px] bg-white px-3.5 py-3 shadow-card", on ? "border-ink" : "border-white")}>
                <input type="checkbox" className="sr-only" checked={on} onChange={() => toggle(c.id)} />
                <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", TONES[i % TONES.length])}><Icon icon={Book02Icon} /></span>
                <span className="min-w-0 flex-1"><span className="block font-bold">{c.code}</span><span className="block text-[13px] text-text-2">{c.title}</span>{c.level !== undefined && <span className="mt-0.5 block text-xs text-grey-text">{c.level} level{c.dept ? ` · ${c.dept}` : ""}</span>}</span>
                <span aria-hidden="true" className={cn("flex size-[26px] items-center justify-center rounded-lg border-[1.5px] transition-colors duration-[220ms]", on ? "border-ink bg-ink text-lime" : "border-[#C9D2D6]")}>
                  {on && <Icon icon={Tick02Icon} size={16} strokeWidth={2} className="draw" />}
                </span>
              </label>
            );
          })}
          {!query && hasSuggested && !showAll && courses.length > shown.length && (
            <button type="button" onClick={() => setShowAll(true)} className="min-h-12 rounded-[20px] border-[1.5px] border-dashed border-[#C9D2D6] px-4 text-sm font-semibold">
              Show all {courses.length} courses (other levels and departments)
            </button>
          )}
          {!query && !hasSuggested && (
            <p className="text-center text-xs text-text-2">No courses are listed for your department and level yet, so here’s every course. Pick any you take.</p>
          )}
          {shown.length === 0 && (
            <p className="rounded-[20px] bg-white p-5 text-center text-sm text-text-2">No course matches “{query}”. <button type="button" onClick={() => setQuery("")} className="font-semibold text-ink underline">Clear search</button></p>
          )}
        </div>
      </fieldset>
      <div className={from === "profile" ? "sticky bottom-[96px] z-10 -mx-[18px] bg-[linear-gradient(180deg,rgba(231,238,242,0),var(--mist)_35%)] px-[18px] pb-4 pt-8 lg:bottom-0" : "fixed inset-x-0 bottom-0 bg-[linear-gradient(180deg,rgba(231,238,242,0),var(--mist)_35%)] px-5 pb-[max(30px,env(safe-area-inset-bottom))] pt-10"}>
        <div className="mx-auto max-w-[440px]">
          {error && <p role="alert" className="mb-2 rounded-2xl bg-danger-soft px-3.5 py-3 text-sm text-[#8E2F2B]">{error}</p>}
          <Button type="button" onClick={submit} loading={pending} loadingLabel="Saving" className="w-full">
            {from === "profile" ? `Save ${n} course${n === 1 ? "" : "s"}` : n === 0 ? "Continue without courses" : `Continue with ${n} course${n === 1 ? "" : "s"}`}
          </Button>
          <p className="sr-only" aria-live="polite">{n} selected</p>
          
        </div>
      </div>
    </>
  );
}
