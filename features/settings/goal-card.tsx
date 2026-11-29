"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { saveGoal } from "./actions";

/** Weekly goal: materials completed per week (1–30). Empty = no goal. */
export function GoalCard({ goal: initial }: { goal: number | null }) {
  const [saved, setSaved] = useState(initial);
  const [value, setValue] = useState(initial ? String(initial) : "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(next: number | null) {
    setError(null);
    start(async () => {
      const r = await saveGoal(next);
      if (r.ok) { setSaved(next); if (next === null) setValue(""); toast.success(next ? "Weekly goal saved" : "Weekly goal removed"); } else setError(r.error);
    });
  }

  return (
    <section id="goal" aria-labelledby="goal-h" className="mb-4 scroll-mt-6 rounded-[22px] border border-white/90 bg-white p-4 shadow-card">
      <h2 id="goal-h" className="font-semibold">Weekly study goal</h2>
      <p className="text-xs text-text-2">Materials you want to complete each week. Your dashboard gauge tracks it.</p>
      <form className="mt-3 flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); const n = Number(value); if (!Number.isInteger(n) || n < 1 || n > 30) { setError("Enter a whole number from 1 to 30."); return; } submit(n); }}>
        <label htmlFor="goal-input" className="sr-only">Materials per week</label>
        <input id="goal-input" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, "").slice(0, 2))} placeholder="e.g. 5"
          className="h-11 w-24 rounded-full border border-line bg-white px-4 text-sm" />
        <span className="text-sm text-text-2">per week</span>
        <Button type="submit" size="sm" variant="ink" loading={pending} loadingLabel="Saving" disabled={!value || Number(value) === saved}>Save goal</Button>
        {saved !== null && <Button type="button" size="sm" variant="white" disabled={pending} onClick={() => submit(null)}>Remove</Button>}
      </form>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </section>
  );
}
