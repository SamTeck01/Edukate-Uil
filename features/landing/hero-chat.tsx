"use client";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Mic01Icon, SentIcon, SparklesIcon } from "@hugeicons/core-free-icons";

type Turn = { q: string; a: string; cite?: string };
const SCRIPT: Turn[] = [
  { q: "Explain SN2 reactions simply", a: "In an SN2 reaction, the nucleophile attacks the carbon from the back while the leaving group departs, all in one step.", cite: "Lecture 4 · p. 15" },
  { q: "Quiz me on it", a: "Question 1 of 5: Why is SN2 slower at a tertiary carbon?" },
];

type Msg = { id: number; who: "me" | "bot"; text: string; cite?: string; done?: boolean };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Looping, scripted Buhari demo inside the hero phone. Pauses off-screen / hidden tab; static under reduced motion. */
export function HeroChat() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const [sendPulse, setSendPulse] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const visible = useRef(true);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setMsgs(SCRIPT.flatMap((t, i) => [{ id: i * 2, who: "me" as const, text: t.q }, { id: i * 2 + 1, who: "bot" as const, text: t.a, cite: t.cite, done: true }]));
      return;
    }
    const io = new IntersectionObserver(([e]) => { visible.current = e.isIntersecting; });
    if (root.current) io.observe(root.current);
    let alive = true;
    const wait = async (ms: number) => { await sleep(ms); while (alive && (!visible.current || document.hidden)) await sleep(250); };

    (async () => {
      await wait(1100);
      while (alive) {
        let id = 0;
        for (const t of SCRIPT) {
          for (let i = 2; i <= t.q.length + 1 && alive; i += 2) { setDraft(t.q.slice(0, i)); await wait(70); }
          await wait(260);
          setSendPulse((n) => n + 1);
          setDraft("");
          setMsgs((m) => [...m, { id: id++, who: "me", text: t.q }]);
          await wait(380);
          setThinking(true);
          await wait(900);
          setThinking(false);
          const words = t.a.split(" ");
          const bid = id++;
          setMsgs((m) => [...m, { id: bid, who: "bot", text: "", cite: t.cite }]);
          for (let w = 1; w <= words.length && alive; w++) {
            setMsgs((m) => m.map((x) => (x.id === bid ? { ...x, text: words.slice(0, w).join(" ") } : x)));
            await wait(55);
          }
          setMsgs((m) => m.map((x) => (x.id === bid ? { ...x, done: true } : x)));
          await wait(1300);
        }
        await wait(2600);
        setMsgs([]);
        await wait(500);
      }
    })();
    return () => { alive = false; io.disconnect(); };
  }, []);

  return (
    <div ref={root} className="demo-layer flex flex-1 flex-col overflow-hidden">
      <div className="flex flex-1 flex-col justify-end gap-3 px-3.5 py-2 text-[13px]">
        {msgs.map((m) =>
          m.who === "me" ? (
            <div key={m.id} className="msg-fly max-w-[78%] self-end rounded-[16px_16px_4px_16px] bg-[#D6EFC1] px-3 py-2.5">{m.text}</div>
          ) : (
            <div key={m.id} className="chat-step flex items-start gap-2">
              <Orb />
              <div className="rounded-[16px_16px_16px_4px] bg-white px-3 py-2.5 leading-[1.45]">
                {m.text}
                {m.cite && m.done && <span className="pop-in mt-2 flex w-fit rounded-full bg-[#EEF2F4] px-2 py-[3px] text-[11px] font-semibold">{m.cite}</span>}
              </div>
            </div>
          ),
        )}
        {thinking && (
          <div className="chat-step flex items-center gap-2">
            <Orb breathing />
            <span className="flex gap-1 rounded-full bg-white px-3 py-3">
              {[0, 1, 2].map((i) => <span key={i} className="typing-dot size-1.5 rounded-full bg-grey-text" style={{ animationDelay: `${i * 140}ms` }} />)}
            </span>
          </div>
        )}
      </div>
      <div className="px-3 pb-3.5 pt-2.5">
        <div className="mb-2 flex gap-1.5 text-[11px] font-semibold">
          {["Make flashcards", "Simplify", "Key points"].map((c) => <span key={c} className="rounded-full bg-white px-2.5 py-1.5">{c}</span>)}
        </div>
        <div className="flex items-center gap-2 rounded-[20px] border border-[#CFEFB4] bg-white py-2.5 pl-3.5 pr-2.5">
          <span className={`flex-1 truncate text-[13px] ${draft ? "text-ink" : "text-grey-text"}`}>
            {draft || "Ask about this material…"}{draft && <span className="caret ml-px inline-block h-3.5 w-px translate-y-0.5 bg-ink" />}
          </span>
          <span className="flex size-8 items-center justify-center rounded-full border border-[#E2E8EB]"><Icon icon={Mic01Icon} size={16} /></span>
          <span key={sendPulse} className={`flex size-8 items-center justify-center rounded-full bg-lime ${sendPulse ? "send-press" : ""}`}><Icon icon={SentIcon} size={16} /></span>
        </div>
      </div>
    </div>
  );
}

function Orb({ breathing }: { breathing?: boolean }) {
  return (
    <span className={`${breathing ? "orb-breathe" : ""} flex size-[26px] shrink-0 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#C8FA9E,var(--lime)_70%)]`}>
      <Icon icon={SparklesIcon} size={14} />
    </span>
  );
}
