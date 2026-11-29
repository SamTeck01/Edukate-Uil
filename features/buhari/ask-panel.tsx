"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { SentIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { DAILY_LIMIT, isRefusal, parseCitations, type Mode } from "@/lib/ai/buhari";
import { Orb } from "./orb";

type Msg = { id: string; role: "user" | "assistant"; content: string; citations: number[]; error?: boolean };
export type InitialSession = { id: string; mode: string; messages: { id: string; role: string; content: string; citations: number[] }[] };

const SUGGEST = ["Explain this topic simply", "Give an example", "What are the key points?", "What should I remember for an exam?"];
const chip = "flex h-11 shrink-0 items-center rounded-full bg-white px-4 text-sm font-semibold shadow-card active:scale-[0.97] disabled:opacity-50";

export function AskPanel({ materialId, title, initial, used, onSummary }: { materialId: string; title: string; initial: InitialSession | null; used: number; onSummary: () => void }) {
  const [sessionId, setSessionId] = useState<string | undefined>(initial?.id);
  const [mode, setMode] = useState<Mode>(initial?.mode === "guide" ? "guide" : "explain");
  const [msgs, setMsgs] = useState<Msg[]>((initial?.messages ?? []).map((m) => ({ ...m, role: m.role as Msg["role"] })));
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [limit, setLimit] = useState(used >= DAILY_LIMIT);
  const [failed, setFailed] = useState<string | null>(null); // last question that couldn't be answered
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs, thinking]);

  async function send(question: string, showAnswer = false) {
    const q = question.trim();
    if (!q || busy || limit) return;
    setBusy(true); setThinking(true); setFailed(null); setText("");
    const uid = crypto.randomUUID(), aid = crypto.randomUUID();
    setMsgs((m) => [...m, { id: uid, role: "user", content: q, citations: [] }]);
    try {
      const res = await fetch("/api/buhari/ask", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ materialId, sessionId, question: q, mode, showAnswer }) });
      if (res.status === 429) { setLimit(true); setMsgs((m) => m.filter((x) => x.id !== uid)); return; }
      if (!res.ok || !res.body) throw new Error(String(res.status));
      setSessionId(res.headers.get("x-session-id") ?? sessionId);
      const reader = res.body.getReader(); const dec = new TextDecoder(); let acc = "";
      setThinking(false);
      setMsgs((m) => [...m, { id: aid, role: "assistant", content: "", citations: [] }]);
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        const snap = acc;
        setMsgs((m) => m.map((x) => (x.id === aid ? { ...x, content: snap } : x)));
      }
      const clean = acc.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
      setMsgs((m) => m.map((x) => (x.id === aid ? { ...x, content: clean, citations: isRefusal(clean) ? [] : parseCitations(clean) } : x)));
    } catch {
      setMsgs((m) => m.filter((x) => x.id !== uid));
      setFailed(q);
    } finally {
      setBusy(false); setThinking(false);
    }
  }
  const last = msgs.at(-1);
  const guideActive = mode === "guide" && last?.role === "assistant" && !isRefusal(last.content);
  const reset = () => { setSessionId(undefined); setMsgs([]); setFailed(null); };

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-xs text-text-2">Only answers from: <span className="font-semibold text-ink">{title}</span></p>
        {msgs.length > 0 && <button type="button" onClick={reset} className="h-11 shrink-0 px-2 text-sm font-semibold underline">New chat</button>}
      </div>

      <div className="mt-2 flex min-h-[240px] flex-col gap-3" aria-live="polite" data-testid="chat">
        {msgs.length === 0 && !thinking && (
          <div className="rounded-[24px] bg-white p-5 shadow-card">
            <div className="flex items-center gap-2.5"><Orb /><p className="font-semibold">Ask about this material</p></div>
            <p className="mt-1.5 text-sm text-text-2">I answer only from this material and tell you the page. If it isn’t covered, I’ll say so.</p>
            <div className="mt-3 flex flex-wrap gap-2">{SUGGEST.map((s) => <button key={s} type="button" onClick={() => send(s)} className="min-h-11 rounded-full bg-mist px-4 text-sm font-semibold active:scale-[0.97]">{s}</button>)}</div>
          </div>
        )}
        {msgs.map((m) => (
          <motion.div key={m.id} layout="position" initial={{ opacity: 0, y: m.role === "user" ? 12 : 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }}
            className={m.role === "user" ? "flex justify-end" : "flex items-start gap-2"}>
            {m.role === "assistant" && <Orb />}
            <div data-testid={m.role === "assistant" ? "answer" : undefined} className={m.role === "user" ? "max-w-[85%] rounded-[20px] rounded-br-md bg-ink px-4 py-2.5 text-white" : "max-w-[88%] rounded-[20px] rounded-tl-md bg-white px-4 py-3 shadow-card"}>
              <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{m.content}</p>
              {m.citations.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {m.citations.map((p) => <Link key={p} href={`/materials/${materialId}?page=${p}`} data-testid="cite" className="rounded-full bg-lime px-2.5 py-1 text-xs font-semibold">p. {p}</Link>)}
                </div>
              )}
            </div>
          </motion.div>
        ))}
        {thinking && <div role="status" className="flex items-center gap-2"><Orb thinking /><span className="text-sm text-text-2">Buhari is thinking…</span></div>}
        {failed && (
          <div role="alert" className="rounded-[20px] bg-danger-soft px-4 py-3 text-sm">
            <p className="font-semibold text-danger">Buhari is busy, try again in a moment.</p>
            <button type="button" onClick={() => send(failed)} className="mt-1 h-11 font-semibold underline">Retry</button>
          </div>
        )}
        {limit && <p role="status" className="rounded-[20px] bg-[#FFF4E0] px-4 py-3 text-sm font-semibold text-[#8A5E10]">You’ve used today’s {DAILY_LIMIT} questions. Buhari will be ready for more tomorrow, and your summary is always available.</p>}
        <div ref={end} />
      </div>

      {guideActive && (
        <div className="mt-3 flex gap-2">
          <button type="button" disabled={busy} onClick={() => send("Next hint please.")} className={chip}>Next hint</button>
          <button type="button" disabled={busy} onClick={() => send("Show the answer to my last question.", true)} className={`${chip} !bg-ink !text-white`}>Show answer</button>
        </div>
      )}

      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1" aria-label="Quick actions">
        <button type="button" onClick={onSummary} className={chip}>Summarise</button>
        <button type="button" disabled={busy || limit} onClick={() => send("Explain the main ideas of this material in simple words.")} className={chip}>Simplify</button>
        <button type="button" disabled={busy || limit} onClick={() => send("List the key points of this material.")} className={chip}>Key points</button>
        <Link href={`/flashcards/${materialId}`} className={chip}>Make flashcards</Link>
        <Link href={`/quiz/${materialId}`} className={chip}>Quiz me</Link>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); void send(text); }} className="sticky bottom-24 mt-2 rounded-[24px] bg-white p-2 shadow-card md:bottom-4">
        <div role="radiogroup" aria-label="Mode" className="mb-1.5 flex gap-1 px-1">
          {(["explain", "guide"] as const).map((m) => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className={`h-9 rounded-full px-3.5 text-xs font-semibold ${mode === m ? "bg-ink text-white" : "bg-mist"}`}>{m === "explain" ? "Explain" : "Guide me"}</button>
          ))}
        </div>
        <div className="flex items-end gap-2">
          <textarea value={text} onChange={(e) => setText(e.target.value.slice(0, 1000))} rows={1} maxLength={1000} aria-label="Ask about this material" placeholder="Ask about this material…" disabled={limit}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(text); } }}
            className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl bg-mist px-4 py-2.5 text-base outline-none" />
          <button type="submit" disabled={busy || limit || !text.trim()} aria-label="Send" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-lime disabled:opacity-50 active:scale-95"><Icon icon={SentIcon} size={20} /></button>
        </div>
      </form>
    </div>
  );
}
