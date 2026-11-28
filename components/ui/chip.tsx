"use client";
import { AnimatePresence, motion } from "motion/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "./icon";
import { cn } from "@/lib/utils";

/** Filter chip: selected crossfades white→ink 160 ms and the ✕ slides in from 4 px right. */
export function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick}
      className={cn("inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors duration-[160ms]",
        selected ? "border-ink bg-ink text-white" : "border-white bg-white text-ink shadow-card")}>
      {children}
      <AnimatePresence initial={false}>
        {selected && (
          <motion.span initial={{ opacity: 0, x: 4 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 4, transition: { duration: 0.11 } }} transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}>
            <Icon icon={Cancel01Icon} size={14} />
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

/** Wraps a row of removable chips so neighbours close the gap when one is removed. */
export function ChipGroup({ children, label }: { children: React.ReactNode; label: string }) {
  return <motion.div layout role="group" aria-label={label} className="flex flex-wrap gap-2">{children}</motion.div>;
}
