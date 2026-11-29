"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { rateCard } from "./actions";
import { NEW_CARD, intervalLabel, schedule, RATINGS, type CardState, type Rating } from "@/lib/study/sm2";

export type DeckCard = { id: string; front: string; back: string; page: number | null };
type Props = { materialId: string; label: string; cards: DeckCard[]; states: Record<string, CardState>; dueIds: string[]; isStaff: boolean };

const RATING_STYLE: Record<Rating, string> = { again: "bg-danger-soft text-danger", hard: "bg-peach text-peach-fg", good: "bg-lime-soft text-[#2F5A20]", easy: "bg-mint text-mint-fg" };
const LABEL: Record<Rating, string> = { again: "Again", hard: "Hard", good: "Good", easy: "Easy" };

export function Deck({ materialId, label, cards, states: initial, dueIds }: Props) {
  const byId = useRef(new Map(cards.map((c) => [c.id, c]))).current;
  const [states, setStates] = useState(initial);
  const [queue, setQueue] = useState<string[]>(dueIds);
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [last, setLast] = useState<Record<string, Rating>>({});
  const [busy, setBusy] = useState(false);
  const [ghost, setGhost] = useState<{ key: number; card: DeckCard; r: Rating } | null>(null);
  const [started, setStarted] = useState(dueIds.length > 0);

  const start = (ids: string[]) => { setQueue(ids); setPos(0); setFlipped(false); setLast({}); setStarted(true); };

  if (!started) {
    return (
      <Panel title="You’re all caught up" body={`No cards are due in ${label}. You can still practise the whole deck.`}>
        <Button onClick={() => start(cards.map((c) => c.id))}>Practise all {cards.length} cards</Button>
      </Panel>
    );
  }

  if (pos >= queue.length) {
    const ids = Object.keys(last);
    const revise = ids.filter((i) => last[i] === "again" || last[i] === "hard");
    const understood = ids.length - revise.length;
    return (
      <Panel title="Session complete" body={`${ids.length} cards reviewed.`}>
        <div className="mt-1 grid w-full grid-cols-2 gap-2 text-sm">
          <div className="rounded-2xl bg-mint p-3"><p className="text-2xl font-semibold text-success">{understood}</p>understood</div>
          <div className="rounded-2xl bg-peach p-3"><p className="text-2xl font-semibold text-peach-fg">{revise.length}</p>need revision</div>
        </div>
        <div className="mt-5 flex w-full flex-col gap-2">
          {revise.length > 0 && <Button onClick={() => start(revise)}>Review {revise.length} to revise</Button>}
          <Button variant="white" onClick={() => start(cards.map((c) => c.id))}>Restart deck</Button>
          <Link href={`/materials/${materialId}`} className="inline-flex h-12 items-center justify-center font-semibold text-success">Back to material</Link>
        </div>
      </Panel>
    );
  }

  const card = byId.get(queue[pos])!;
  const st = states[card.id] ?? NEW_CARD;
  const pct = Math.round((pos / queue.length) * 100);

  async function rate(r: Rating) {
    if (busy) return;
    setBusy(true);
    const next = schedule(st, r);
    setStates((s) => ({ ...s, [card.id]: { ease: next.ease, intervalDays: next.intervalDays, reps: next.reps } }));
    setLast((l) => ({ ...l, [card.id]: r }));
    if (r === "again") setQueue((q) => [...q, card.id]); // reappears later in this session
    setGhost({ key: Date.now(), card, r });
    window.setTimeout(() => setGhost(null), 320);
    setFlipped(false);
    setPos((p) => p + 1);
    const res = await rateCard(card.id, r);
    if (!res.ok) toast.error(res.error);
    setBusy(false);
  }

  return (
    <div>
      <div className="flex items-center justify-between text-sm"><span className="font-semibold">Card {pos + 1} of {queue.length}</span><span className="text-text-2">{queue.length - pos - 1} left</span></div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Deck progress">
        <div className="h-full origin-left rounded-full bg-lime transition-transform duration-[var(--dur-base)] ease-[var(--ease-out)]" style={{ transform: `scaleX(${pct / 100})` }} />
      </div>

      <div className="relative mt-4">
      {ghost && (
        <div key={ghost.key} aria-hidden="true" className={`pointer-events-none absolute inset-0 z-10 flex flex-col rounded-[24px] bg-white p-6 shadow-card ${ghost.r === "again" || ghost.r === "hard" ? "fly-left" : "fly-right"}`}>
          <p className="text-xs font-semibold text-success">Answer</p>
          <p className="mt-3 text-lg leading-snug">{ghost.card.back}</p>
        </div>
      )}
      <button type="button" key={card.id} onClick={() => setFlipped((f) => !f)} aria-label={flipped ? "Show question" : "Reveal answer"}
        className={`block h-[300px] w-full text-left [perspective:1000px] ${ghost ? "card-in" : ""}`} data-testid="card">
        <span className="relative block size-full">
          <Face hidden={flipped} rotate={false}>
            <p className="text-xs font-semibold text-text-2">Question{card.page ? ` · p. ${card.page}` : ""}</p>
            <p className="mt-3 text-xl font-semibold leading-snug">{card.front}</p>
            <p className="mt-auto pt-4 text-center text-sm text-text-2">Tap to reveal the answer</p>
          </Face>
          <Face hidden={!flipped} rotate>
            <p className="text-xs font-semibold text-success">Answer{card.page ? ` · p. ${card.page}` : ""}</p>
            <p className="mt-3 text-lg leading-snug">{card.back}</p>
          </Face>
        </span>
      </button>
      </div>

      {flipped ? (
        <div className="mt-4">
          <p className="mb-2 text-center text-sm font-semibold">How well did you know this?</p>
          <div className="grid grid-cols-4 gap-2">
            {RATINGS.map((r) => (
              <button key={r} type="button" disabled={busy} onClick={() => void rate(r)} className={`flex min-h-14 flex-col items-center justify-center rounded-2xl text-sm font-semibold ${RATING_STYLE[r]}`}>
                {LABEL[r]}<span className="text-[11px] font-medium opacity-80">{intervalLabel(st, r)}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <Button className="mt-4 w-full" onClick={() => setFlipped(true)}>Show answer</Button>
      )}
      <Link href={`/buhari?material=${materialId}`} className="mt-4 flex h-11 items-center justify-center text-sm font-semibold text-success">Ask Buhari about this card</Link>
    </div>
  );
}

/** 3D flip on Y (420 ms, perspective on the parent); reduced motion swaps to a crossfade. */
function Face({ hidden, rotate, children }: { hidden: boolean; rotate: boolean; children: React.ReactNode }) {
  const angle = rotate ? (hidden ? "rotateY(180deg)" : "rotateY(0deg)") : hidden ? "rotateY(-180deg)" : "rotateY(0deg)";
  return (
    <span aria-hidden={hidden} style={{ transform: angle, opacity: hidden ? 0 : 1 }}
      className="absolute inset-0 flex flex-col rounded-[24px] bg-white p-6 shadow-card transition-[transform,opacity] duration-[420ms] [backface-visibility:hidden] motion-reduce:!transform-none motion-reduce:duration-150">
      {children}
    </span>
  );
}

function Panel({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-[24px] bg-white px-6 py-8 text-center shadow-card">
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mb-5 mt-1 max-w-xs text-sm text-text-2">{body}</p>
      {children}
    </div>
  );
}
