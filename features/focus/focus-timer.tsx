"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { elapsedMs, fmt, isDone, pause, remainingMs, resume, start, type TimerState } from "@/lib/study/focus";
import { saveFocusSession, setFocusMinutes } from "./actions";

const KEY = "edukate:focus";
const read = (): TimerState => {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (v && typeof v.status === "string") return v as TimerState; } catch { /* ignore */ }
  return { status: "idle" };
};
const write = (s: TimerState) => { try { if (s.status === "idle") localStorage.removeItem(KEY); else localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ } };

type Props = { defaultMinutes: number; material: { id: string; title: string } | null };

/** Wall-clock timer: state lives in localStorage + Date.now(), the 1 s interval only re-renders. */
export function FocusTimer({ defaultMinutes, material }: Props) {
  const [state, setState] = useState<TimerState>({ status: "idle" });
  const [now, setNow] = useState(() => Date.now());
  const [minutes, setMinutes] = useState(defaultMinutes);
  const [hidden, setHidden] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startT] = useTransition();
  const finishing = useRef(false);

  useEffect(() => { // restore after mount (localStorage is client-only)
    const s = read(); setState(s); setNow(Date.now());
    if (s.status !== "idle") setMinutes(s.durationMin);
  }, []);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const vis = () => { setHidden(document.hidden); tick(); };
    const id = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", vis); };
  }, []);

  const update = (s: TimerState) => { setState(s); write(s); };

  const finish = useCallback((s: TimerState, completed: boolean) => {
    if (s.status === "idle" || finishing.current) return;
    const mins = completed ? s.durationMin : Math.floor(elapsedMs(s, Date.now()) / 60_000);
    finishing.current = true;
    update({ status: "idle" });
    if (mins < 1) { setMessage("Session stopped. Sessions under a minute aren’t saved."); finishing.current = false; return; }
    startT(async () => {
      const r = await saveFocusSession({ startedAt: s.startedAt, minutes: mins, completed, materialId: s.materialId });
      finishing.current = false;
      if (r.ok) { setSaveError(null); setMessage(completed ? `Nice work. ${mins} minutes focused.` : `Session saved. ${mins} minute${mins === 1 ? "" : "s"} focused.`); toast.success("Focus session saved"); }
      else setSaveError(r.error);
    });
  }, []);

  useEffect(() => { if (isDone(state, now)) finish(state, true); }, [state, now, finish]);

  const running = state.status === "running";
  const idle = state.status === "idle";
  const left = idle ? minutes * 60_000 : remainingMs(state, now);
  const linked = !idle ? state.materialId : material?.id ?? null;

  return (
    <div className="rounded-[28px] bg-ink p-6 text-white">
      <div className="flex items-center justify-between text-xs text-[#B9C1BB]">
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className={`inline-block size-2 rounded-full bg-lime ${running ? "motion-safe:animate-pulse" : ""}`} style={{ animationPlayState: hidden ? "paused" : "running" }} />
          {running ? "Focusing" : state.status === "paused" ? "Paused" : "Ready"}
        </span>
        {material && linked && <Link href={`/materials/${material.id}`} className="max-w-[55%] truncate underline">{material.title}</Link>}
      </div>
      <p role="timer" aria-label="Time remaining" data-testid="focus-time" className="my-6 text-center text-[64px] font-semibold leading-none tracking-[-0.03em] tabular-nums">{fmt(left)}</p>

      {idle && (
        <div role="radiogroup" aria-label="Session length" className="mb-5 flex justify-center gap-2">
          {[15, 25, 45].map((m) => (
            <button key={m} role="radio" aria-checked={minutes === m} type="button" onClick={() => { setMinutes(m); void setFocusMinutes(m); }}
              className={`h-11 min-w-[64px] rounded-full px-4 text-sm font-semibold ${minutes === m ? "bg-lime text-ink" : "bg-white/10 text-white"}`}>{m} min</button>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        {idle && <Button className="flex-1" onClick={() => { setMessage(null); update(start(Date.now(), minutes, material?.id ?? null)); setNow(Date.now()); }}>Start</Button>}
        {running && <Button className="flex-1" variant="white" onClick={() => update(pause(state, Date.now()))}>Pause</Button>}
        {state.status === "paused" && <Button className="flex-1" onClick={() => update(resume(state, Date.now()))}>Resume</Button>}
        {!idle && <Button variant="white" loading={pending} loadingLabel="Saving" onClick={() => finish(state, false)}>Stop</Button>}
      </div>
      <p aria-live="polite" className="mt-4 min-h-5 text-center text-sm text-[#B9C1BB]">{message}</p>
      {saveError && <p role="alert" className="text-center text-sm text-[#FF9C96]">{saveError}</p>}
    </div>
  );
}
