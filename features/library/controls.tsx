"use client";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Chip } from "@/components/ui/chip";
import { Tabs } from "@/components/ui/tabs";
import { MATERIAL_TYPE } from "@/features/materials/labels";
import { FilterSheet, type FilterOptions } from "./filter-sheet";
import { FILTER_KEYS, type LibraryParams } from "./params";
import { SearchBar } from "./search-bar";
import { useLibraryUrl } from "./use-library-url";

export function LibraryControls({ params, options, total, children }: {
  params: LibraryParams; options: FilterOptions; total: number; children: React.ReactNode;
}) {
  const { update, pending } = useLibraryUrl();
  const [open, setOpen] = useState(false);
  const active = FILTER_KEYS.filter((k) => params[k] !== undefined);

  const label = (k: (typeof FILTER_KEYS)[number]): string => {
    const v = params[k];
    switch (k) {
      case "dept": return options.departments.find((d) => d.id === v)?.name ?? "Department";
      case "level": return `${v} level`;
      case "sem": return v === "first" ? "First semester" : "Second semester";
      case "course": return options.courses.find((c) => c.id === v)?.code ?? "Course";
      case "type": return MATERIAL_TYPE[v as keyof typeof MATERIAL_TYPE]?.label ?? "Type";
      case "session": return String(v);
    }
  };

  return (
    <>
      <SearchBar initial={params.q ?? ""} activeFilters={active.length} onOpenFilters={() => setOpen(true)} />

      {active.length > 0 && (
        <motion.div layout role="group" aria-label="Active filters" className="mt-3 flex flex-wrap items-center gap-1.5">
          <AnimatePresence initial={false}>
            {active.map((k) => (
              <motion.span key={k} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.16 } }}>
                <Chip selected onClick={() => update({ [k]: undefined })}><span>{label(k)}</span><span className="sr-only">, remove filter</span></Chip>
              </motion.span>
            ))}
          </AnimatePresence>
          <button type="button" onClick={() => update(Object.fromEntries(FILTER_KEYS.map((k) => [k, undefined])))} className="min-h-11 px-2 text-sm font-semibold text-text-2 underline">Clear filters</button>
        </motion.div>
      )}

      <div className="mt-[18px] flex flex-wrap items-center justify-between gap-2">
        <p aria-live="polite" className="text-sm text-text-2">
          <b className="font-semibold text-ink">{total} result{total === 1 ? "" : "s"}</b>{params.q ? <> for “{params.q}”</> : null}
        </p>
        <Tabs label="Sort by" className="!bg-[#DCE4E8]" value={params.sort} onChange={(s) => update({ sort: s })}
          options={[{ value: "newest", label: "Newest" }, { value: "useful", label: "Most useful" }]} />
      </div>

      <div aria-busy={pending} className={pending ? "opacity-60 transition-opacity duration-[var(--dur-fast)]" : "transition-opacity duration-[var(--dur-fast)]"}>
        {children}
      </div>

      <FilterSheet open={open} onClose={() => setOpen(false)} options={options}
        initial={Object.fromEntries(FILTER_KEYS.map((k) => [k, params[k] === undefined ? undefined : String(params[k])]))}
        onApply={(v) => { setOpen(false); update(Object.fromEntries(FILTER_KEYS.map((k) => [k, v[k]]))); }} />
    </>
  );
}
