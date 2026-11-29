"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { removeExam, saveExam } from "./actions";

type Props = { courseId: string; code: string; title: string; official: string | null; personal: string | null };

/** One course row: official date (read-only) + the student's own editable date. `personal` is YYYY-MM-DD (Lagos). */
export function ExamRow({ courseId, code, title, official, personal }: Props) {
  const [date, setDate] = useState(personal ?? "");
  const [saved, setSaved] = useState(personal);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function save() {
    setError(null);
    start(async () => {
      const r = await saveExam({ courseId, date });
      if (r.ok) { setSaved(date); toast.success(`${code} exam date saved`); } else setError(r.error);
    });
  }
  function remove() {
    setError(null);
    start(async () => {
      const r = await removeExam(courseId);
      if (r.ok) { setSaved(null); setDate(""); toast.success(`${code} exam date removed`); } else setError(r.error);
    });
  }

  return (
    <li className="rounded-[22px] border border-white/90 bg-white p-4 shadow-card" data-course={code}>
      <p className="font-bold">{code}</p>
      <p className="text-xs text-text-2">{title}</p>
      {official && <p className="mt-2 text-xs text-text-2">Official date: <span className="font-semibold text-ink">{official}</span></p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor={`exam-${courseId}`}>{code} exam date</label>
        <input id={`exam-${courseId}`} type="date" value={date} onChange={(e) => setDate(e.target.value)}
          className="h-11 min-w-0 flex-1 rounded-full border border-line bg-white px-4 text-sm" />
        <Button size="sm" variant="ink" onClick={save} disabled={!date || date === saved} loading={pending} loadingLabel="Saving">Save</Button>
        {saved && <Button size="sm" variant="white" onClick={remove} disabled={pending} aria-label={`Remove ${code} exam date`}>Remove</Button>}
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </li>
  );
}
