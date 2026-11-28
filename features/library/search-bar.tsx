"use client";
import { useEffect, useRef, useState } from "react";
import { Cancel01Icon, FilterHorizontalIcon, Search01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { useLibraryUrl } from "./use-library-url";

/** Search box: debounced (300 ms) into ?q=, so results update as you type and Back restores the query. */
export function SearchBar({ initial, activeFilters, onOpenFilters }: { initial: string; activeFilters: number; onOpenFilters: () => void }) {
  const { update } = useLibraryUrl();
  const [value, setValue] = useState(initial);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const t = setTimeout(() => update({ q: value.trim() || undefined }), 300);
    return () => clearTimeout(t);
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <form role="search" onSubmit={(e) => { e.preventDefault(); update({ q: value.trim() || undefined }); }}
      className="field-glow mt-4 flex h-[54px] items-center gap-2.5 rounded-full border border-[#CFEFB4] bg-white pl-[18px] pr-2 shadow-card">
      <Icon icon={Search01Icon} size={19} className="shrink-0 text-grey-text" />
      <label htmlFor="q" className="sr-only">Search the library</label>
      <input id="q" type="search" value={value} onChange={(e) => setValue(e.target.value)} enterKeyHint="search"
        placeholder="Search course codes, materials or topics…" className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-grey-text [&::-webkit-search-cancel-button]:hidden" />
      {value && (
        <button type="button" aria-label="Clear search" onClick={() => { setValue(""); update({ q: undefined }); }} className="flex size-9 shrink-0 items-center justify-center rounded-full text-text-2"><Icon icon={Cancel01Icon} size={16} /></button>
      )}
      <button type="button" onClick={onOpenFilters} aria-label={`Filters${activeFilters ? `, ${activeFilters} active` : ""}`} aria-haspopup="dialog"
        className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-ink text-white">
        <Icon icon={FilterHorizontalIcon} size={18} />
        {activeFilters > 0 && <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 flex size-[18px] items-center justify-center rounded-full bg-lime text-[10px] font-bold text-ink">{activeFilters}</span>}
      </button>
    </form>
  );
}
