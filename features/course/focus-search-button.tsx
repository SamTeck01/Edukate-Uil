"use client";
import { Search01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";

export function FocusSearchButton() {
  return (
    <button type="button" aria-label="Search in course" onClick={() => { const el = document.getElementById("course-q"); el?.scrollIntoView({ block: "center", behavior: "smooth" }); el?.focus({ preventScroll: true }); }}
      className="flex size-11 items-center justify-center rounded-full bg-white shadow-card"><Icon icon={Search01Icon} /></button>
  );
}
