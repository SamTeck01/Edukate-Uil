"use client";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { Add01Icon, CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import { setInMyCourses } from "./actions";

export function MyCoursesToggle({ courseId, code, initial }: { courseId: string; code: string; initial: boolean }) {
  const [on, setOn] = useOptimistic(initial);
  const [pending, start] = useTransition();
  const toggle = () => start(async () => {
    const next = !on;
    setOn(next);
    const res = await setInMyCourses(courseId, next);
    if (!res.ok) toast.error("Couldn’t update My Courses. Try again.");
    else toast.success(next ? `${code} added to My Courses` : `${code} removed from My Courses`);
  });
  return (
    <button type="button" onClick={toggle} disabled={pending} aria-pressed={on}
      className={cn("flex h-11 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors duration-[var(--dur-fast)]",
        on ? "bg-lime-soft text-[#2F5A20]" : "bg-ink text-white")}>
      <Icon key={String(on)} icon={on ? CheckmarkCircle02Icon : Add01Icon} size={16} className={on ? "draw" : undefined} />
      {on ? "In my courses" : "Add to my courses"}
    </button>
  );
}
