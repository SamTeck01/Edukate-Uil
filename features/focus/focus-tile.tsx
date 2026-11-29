"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Timer02Icon } from "@hugeicons/core-free-icons";
import { fmt, remainingMs, type TimerState } from "@/lib/study/focus";

const read = (): TimerState | null => {
  try { const v = JSON.parse(localStorage.getItem("edukate:focus") ?? "null"); return v && typeof v.status === "string" ? (v as TimerState) : null; } catch { return null; }
};

/** Dashboard focus tile: idle shows the default length; a running/paused session counts down live. */
export function FocusTile({ defaultMs }: { defaultMs: number }) {
  const [s, setS] = useState<TimerState | null>(null);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => { setS(read()); setNow(Date.now()); };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  const active = s && s.status !== "idle" && remainingMs(s, now) > 0;
  const running = active && s.status === "running";
  return (
    <Link href="/focus" data-testid="focus-tile" className="block rounded-[22px] bg-ink p-3.5 text-white">
      <span className="flex items-center justify-between">
        <span className="flex size-9 items-center justify-center rounded-full bg-lime/20 text-lime"><Icon icon={Timer02Icon} size={18} /></span>
        {running && <span className="flex items-center gap-1.5 text-[11px] font-semibold text-lime"><span className="focus-dot size-1.5 rounded-full bg-lime" />Focusing</span>}
        {active && !running && <span className="text-[11px] font-semibold text-[#B9C1BB]">Paused</span>}
      </span>
      <p className="mt-3 text-[28px] font-semibold leading-none tracking-[-0.03em] tabular-nums">{fmt(active ? remainingMs(s, now) : defaultMs)}</p>
      <p className="mt-1 text-xs text-[#B9C1BB]">{active ? "Tap to return to your session" : "Start a focus session"}</p>
    </Link>
  );
}
