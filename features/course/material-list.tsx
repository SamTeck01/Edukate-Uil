"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight01Icon, Cancel01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { Tabs } from "@/components/ui/tabs";
import { MATERIAL_TYPE } from "@/features/materials/labels";
import type { Enums } from "@/lib/supabase/types";

export type CourseMaterial = {
  id: string; title: string; type: Enums<"material_type">; pageCount: number | null; verified: boolean;
  session: string | null; status: Enums<"progress_status"> | null; lastPage: number | null;
};
const ORDER = Object.keys(MATERIAL_TYPE) as Enums<"material_type">[];
const PLURAL: Record<string, string> = { lecture_note: "Lecture notes", slides: "Slides", past_question: "Past questions", handout: "Handouts", practical: "Practical materials", other: "Other resources" };

function statusLine(m: CourseMaterial) {
  const parts: string[] = [];
  if (m.pageCount) parts.push(`${m.pageCount} pages`);
  if (m.status === "completed") parts.push("Completed");
  else if (m.status && m.lastPage && m.pageCount) parts.push(`${Math.min(100, Math.round((m.lastPage / m.pageCount) * 100))}% read`);
  else if (m.status) parts.push("In progress");
  else parts.push("not started");
  if (m.verified) parts.push("verified");
  if (m.session) parts.push(m.session);
  return parts.join(" · ");
}

/** Search within the course + type tabs; categories only appear when they have materials. */
export function CourseMaterialList({ materials }: { materials: CourseMaterial[] }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<string>("all");
  const counts = useMemo(() => ORDER.map((t) => [t, materials.filter((m) => m.type === t).length] as const).filter(([, n]) => n > 0), [materials]);
  const q = query.trim().toLowerCase();
  const shown = materials.filter((m) => (type === "all" || m.type === type) && (!q || m.title.toLowerCase().includes(q)));
  const groups = ORDER.map((t) => [t, shown.filter((m) => m.type === t)] as const).filter(([, list]) => list.length > 0);

  return (
    <>
      <div className="field-glow mt-4 flex h-12 items-center gap-2.5 rounded-full border-[1.5px] border-white bg-white px-4 shadow-field">
        <Icon icon={Search01Icon} size={18} className="text-grey-text" />
        <label htmlFor="course-q" className="sr-only">Search in this course</label>
        <input id="course-q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search in this course"
          className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-grey-text [&::-webkit-search-cancel-button]:hidden" />
        {query && <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="-mr-2 flex size-10 items-center justify-center rounded-full text-text-2"><Icon icon={Cancel01Icon} size={16} /></button>}
      </div>

      {counts.length > 1 && (
        <div className="-mr-[18px] mt-3 overflow-x-auto pr-[18px] [scrollbar-width:none]">
          <Tabs label="Material type" className="w-max" value={type} onChange={setType}
            options={[{ value: "all", label: `All ${materials.length}` }, ...counts.map(([t, n]) => ({ value: t, label: `${PLURAL[t]} ${n}` }))]} />
        </div>
      )}

      {groups.length === 0 ? (
        <p className="mt-4 rounded-[20px] bg-white p-5 text-center text-sm text-text-2">
          No material in this course matches “{query}”. <button type="button" onClick={() => setQuery("")} className="font-semibold text-ink underline">Clear search</button>
        </p>
      ) : groups.map(([t, list]) => (
        <section key={t} className="mt-5">
          <h2 className="mb-2.5 text-lg font-semibold">{PLURAL[t]}</h2>
          <ul className="rounded-[22px] bg-white px-3.5 py-1 shadow-card">
            {list.map((m, i) => {
              const meta = MATERIAL_TYPE[m.type];
              return (
                <li key={m.id} className={i < list.length - 1 ? "border-b border-[#EDF1F3]" : undefined}>
                  <Link href={`/materials/${m.id}`} className="group flex items-center gap-3 py-3">
                    <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${meta.tone}`}><Icon icon={meta.icon} size={19} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-snug">{m.title}</span>
                      <span className={`block text-xs ${m.status === "completed" ? "font-semibold text-success" : "text-text-2"}`}>{statusLine(m)}</span>
                    </span>
                    <Icon icon={ArrowRight01Icon} size={18} className="nudge shrink-0 text-text-2" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}
