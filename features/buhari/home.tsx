"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen01Icon, Search01Icon, SparklesIcon, Message01Icon, Layers01Icon, QuestionIcon, TextIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { EmptyState } from "@/components/ui/empty-state";
import { createClient } from "@/lib/supabase/client";
import { timeAgo } from "@/lib/format";
import { Orb } from "./orb";
import type { RecentChat, RecentMaterial } from "./home-queries";

type Picked = { id: string; title: string; code: string };
const card = "rounded-[22px] border border-white/90 bg-white shadow-card";

export function BuhariHome({ recent, chats, suggested = [] }: { recent: RecentMaterial[]; chats: RecentChat[]; suggested?: RecentMaterial[] }) {
  // Never start on a locked screen: preselect the last material opened, else a suggested one.
  const [picked, setPicked] = useState<Picked | null>(recent[0] ?? suggested[0] ?? null);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Picked[] | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setResults(null); setState("idle"); return; }
    setState("loading");
    let stale = false;
    const t = setTimeout(async () => {
      const { data, error } = await createClient().rpc("search_materials", { p_q: term, p_limit: 6, p_offset: 0 });
      if (stale) return;
      if (error) { setState("error"); return; }
      setResults((data ?? []).map((m) => ({ id: m.id, title: m.title, code: m.course_code })));
      setState("idle");
    }, 250);
    return () => { stale = true; clearTimeout(t); };
  }, [q, tick]);

  const tiles = [
    { label: "Summary", icon: TextIcon, href: picked && `/buhari/materials/${picked.id}?tab=summary` },
    { label: "Ask", icon: Message01Icon, href: picked && `/buhari/materials/${picked.id}?tab=ask` },
    { label: "Flashcards", icon: Layers01Icon, href: picked && `/flashcards/${picked.id}` },
    { label: "Quiz", icon: QuestionIcon, href: picked && `/quiz/${picked.id}` },
  ];
  const row = (m: Picked) => (
    <li key={m.id}>
      <button type="button" onClick={() => { setPicked(m); setQ(""); }} aria-pressed={picked?.id === m.id}
        className={`${card} flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left active:scale-[0.99] ${picked?.id === m.id ? "ring-2 ring-lime" : ""}`}>
        <Icon icon={BookOpen01Icon} size={20} />
        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{m.title}</span>
          <span className="block truncate text-xs text-text-2">{m.code}</span></span>
      </button>
    </li>
  );

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex flex-col items-center pt-2 text-center">
        <Orb size={72} />
        <h1 className="mt-4 text-[34px] font-medium leading-[1.05] tracking-[-0.035em]">What are we<br />studying today?</h1>
        <p className="mt-2 max-w-sm text-sm text-text-2">Buhari answers from one material at a time. It is not a general chatbot, and its answers are study help, not official course content.</p>
      </div>

      <section className="mt-6" aria-label="Pick material">
        <label className="relative block">
          <span className="sr-only">Search approved materials</span>
          <Icon icon={Search01Icon} size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-2" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search any approved material…" inputMode="search"
            className="h-12 w-full rounded-full border border-white/90 bg-white pl-11 pr-4 text-base shadow-card outline-none focus:ring-2 focus:ring-lime" />
        </label>
        {state === "loading" && <p role="status" className="mt-3 px-2 text-sm text-text-2">Searching…</p>}
        {state === "error" && <p role="alert" className="mt-3 px-2 text-sm text-danger">Search failed. <button type="button" onClick={() => setTick((n) => n + 1)} className="font-semibold underline">Retry</button></p>}
        {results && state === "idle" && (results.length
          ? <ul className="mt-3 space-y-2" aria-label="Search results">{results.map(row)}</ul>
          : <p className="mt-3 px-2 text-sm text-text-2">No approved material matches “{q.trim()}”. <Link href="/library" className="font-semibold underline">Browse the library</Link></p>)}
      </section>

      <section className="mt-5" aria-label="Chosen material">
        <div className={`${card} p-4`}>
          {picked ? (
            <p className="text-sm"><span className="text-text-2">Buhari will use</span> <span className="font-semibold">{picked.title}</span>{picked.code && <span className="text-text-2"> · {picked.code}</span>}
              <button type="button" onClick={() => setPicked(null)} className="ml-2 font-semibold underline">Change</button></p>
          ) : <p className="text-sm text-text-2">Search above or pick a material below, and Buhari can summarise it, answer questions and quiz you.</p>}
          {picked && <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {tiles.map((t) => t.href ? (
              <Link key={t.label} href={t.href} className="flex h-14 items-center justify-center gap-2 rounded-full bg-lime text-sm font-semibold text-ink active:scale-[0.97]"><Icon icon={t.icon} size={18} />{t.label}</Link>
            ) : (
              <button key={t.label} type="button" disabled className="flex h-14 items-center justify-center gap-2 rounded-full bg-mist text-sm font-semibold text-text-2 opacity-70"><Icon icon={t.icon} size={18} />{t.label}</button>
            ))}
          </div>}
        </div>
      </section>

      {recent.length === 0 && chats.length === 0 && suggested.length > 0 && (
        <section className="mt-6"><h2 className="mb-2 px-1 text-lg font-semibold">Start with</h2><ul className="space-y-2">{suggested.map(row)}</ul></section>
      )}
      {recent.length === 0 && chats.length === 0 ? (suggested.length > 0 ? null : (
        <div className="mt-5"><EmptyState icon={SparklesIcon} title="Open a material to start" description="You haven't opened any materials yet. Find one in the library and Buhari can summarise it, answer questions and quiz you." action={{ label: "Find a material", href: "/library" }} /></div>
      )) : (
        <>
          {recent.length > 0 && (<section className="mt-6"><h2 className="mb-2 px-1 text-lg font-semibold">Continue with</h2><ul className="space-y-2">{recent.map(row)}</ul></section>)}
          {chats.length > 0 && (
            <section className="mt-6"><h2 className="mb-2 px-1 text-lg font-semibold">Recent chats</h2>
              <ul className="space-y-2">{chats.map((c) => (
                <li key={c.id}><Link href={`/buhari/materials/${c.id}?tab=ask`} className={`${card} flex min-h-14 items-center gap-3 px-4 py-2 active:scale-[0.99]`}>
                  <Icon icon={Message01Icon} size={20} /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{c.title}</span>
                    <span className="block truncate text-xs text-text-2">{[c.code, timeAgo(c.updatedAt)].filter(Boolean).join(" · ")}</span></span></Link></li>))}</ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
