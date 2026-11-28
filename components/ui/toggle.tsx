"use client";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** Switch: knob slides 180 ms, track crossfades, one lime glow pulse when turned on. */
export function Toggle({ checked, defaultChecked, onChange, label, disabled, id }: {
  checked?: boolean; defaultChecked?: boolean; onChange?: (v: boolean) => void; label: string; disabled?: boolean; id?: string;
}) {
  const [inner, setInner] = useState(!!defaultChecked);
  const on = checked ?? inner;
  const [pulse, setPulse] = useState(0);
  return (
    <button
      type="button" role="switch" id={id} aria-checked={on} aria-label={label} disabled={disabled}
      onClick={() => { const v = !on; setInner(v); if (v) setPulse((p) => p + 1); onChange?.(v); }}
      className={cn("relative h-[30px] w-[52px] shrink-0 rounded-full p-[3px] transition-colors duration-[var(--dur-fast)]", on ? "bg-ink" : "bg-track", disabled && "opacity-50")}
    >
      <span
        key={pulse}
        className={cn("block size-6 rounded-full transition-transform duration-[var(--dur-fast)] ease-[var(--ease-out)]", on ? "translate-x-[22px] bg-lime" : "translate-x-0 bg-white", on && pulse > 0 && "animate-[glow_600ms_var(--ease-out)_1]")}
      />
    </button>
  );
}
