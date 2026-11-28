"use client";
import { motion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/utils";

/** Segmented control / tabs: the white pill slides under the active label (layoutId, 220 ms). */
export function Tabs<T extends string>({ options, value, onChange, label, className }: {
  options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string; className?: string;
}) {
  const id = useId();
  return (
    <div role="tablist" aria-label={label} className={cn("flex rounded-full bg-white/60 p-1", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button key={o.value} type="button" role="tab" aria-selected={active} onClick={() => onChange(o.value)}
            className={cn("relative flex h-10 flex-1 items-center justify-center rounded-full px-3 text-sm font-semibold", active ? "text-ink" : "text-text-2")}>
            {active && <motion.span layoutId={`tab-${id}`} transition={{ duration: 0.22, ease: [0.65, 0, 0.35, 1] }} className="absolute inset-0 rounded-full bg-white shadow-card" />}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
