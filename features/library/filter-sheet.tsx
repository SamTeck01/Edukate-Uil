"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { ArrowDown01Icon, Cancel01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { MATERIAL_TYPE } from "@/features/materials/labels";
import { FILTER_KEYS } from "./params";

export type FilterOptions = {
  departments: { id: string; name: string }[];
  courses: { id: string; code: string; title: string; department_id: string; level: number }[];
  sessions: string[];
};
type Values = Partial<Record<(typeof FILTER_KEYS)[number], string>>;

/** Bottom sheet (slides up 320 ms, backdrop blur fades in). Applies all filters at once. */
export function FilterSheet({ open, onClose, initial, options, onApply }: {
  open: boolean; onClose: () => void; initial: Values; options: FilterOptions; onApply: (v: Values) => void;
}) {
  const [v, setV] = useState<Values>(initial);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) { setV(initial); setTimeout(() => panel.current?.querySelector("select")?.focus(), 50); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const courses = options.courses.filter((c) => (!v.dept || c.department_id === v.dept) && (!v.level || String(c.level) === v.level));
  const set = (k: keyof Values) => (e: React.ChangeEvent<HTMLSelectElement>) => setV((s) => {
    const n = { ...s, [k]: e.target.value || undefined };
    if ((k === "dept" || k === "level") && n.course && !options.courses.some((c) => c.id === n.course && (!n.dept || c.department_id === n.dept) && (!n.level || String(c.level) === n.level))) n.course = undefined;
    return n;
  });

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <motion.div aria-hidden="true" onClick={onClose} className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.18 } }} transition={{ duration: 0.26 }} />
          <motion.div ref={panel} role="dialog" aria-modal="true" aria-labelledby="filters-title"
            className="relative max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-[30px] bg-white px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-5 shadow-[0_-20px_40px_-24px_rgba(29,33,26,0.3)] sm:mb-6 sm:rounded-[30px]"
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%", transition: { duration: 0.22, ease: [0.7, 0, 0.84, 0] } }} transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}>
            <div className="flex items-center justify-between">
              <h2 id="filters-title" className="text-xl font-semibold">Filters</h2>
              <button type="button" onClick={onClose} aria-label="Close filters" className="flex size-11 items-center justify-center rounded-full bg-surface-2"><Icon icon={Cancel01Icon} size={18} /></button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Select label="Department" value={v.dept} onChange={set("dept")} className="col-span-2"
                options={options.departments.map((d) => [d.id, d.name])} />
              <Select label="Level" value={v.level} onChange={set("level")} options={[100, 200, 300, 400, 500].map((l) => [String(l), `${l} level`])} />
              <Select label="Semester" value={v.sem} onChange={set("sem")} options={[["first", "First"], ["second", "Second"]]} />
              <Select label="Course" value={v.course} onChange={set("course")} className="col-span-2"
                options={courses.map((c) => [c.id, `${c.code} · ${c.title}`])} />
              <Select label="Material type" value={v.type} onChange={set("type")}
                options={Object.entries(MATERIAL_TYPE).map(([k, t]) => [k, t.label])} />
              <Select label="Session" value={v.session} onChange={set("session")} options={options.sessions.map((s) => [s, s])}
                empty={options.sessions.length === 0 ? "None yet" : undefined} />
            </div>
            <div className="mt-6 flex gap-2">
              <Button type="button" variant="white" size="md" className="flex-1" onClick={() => setV({})}>Clear all</Button>
              <Button type="button" size="md" className="flex-[2]" onClick={() => onApply(v)}>Show results</Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function Select({ label, value, onChange, options, className, empty }: {
  label: string; value?: string; onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void; options: string[][]; className?: string; empty?: string;
}) {
  const id = `f-${label.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 ml-1 block text-[13px] font-semibold">{label}</label>
      <div className="field-glow relative flex h-12 items-center rounded-2xl border-[1.5px] border-line bg-white">
        <select id={id} value={value ?? ""} onChange={onChange} disabled={!!empty} className="h-full w-full appearance-none truncate rounded-2xl bg-transparent pl-3.5 pr-8 text-[15px] outline-none disabled:text-grey-text">
          <option value="">{empty ?? "Any"}</option>
          {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <Icon icon={ArrowDown01Icon} size={16} className="pointer-events-none absolute right-3" />
      </div>
    </div>
  );
}
