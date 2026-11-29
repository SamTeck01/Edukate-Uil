"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { submitFeedback } from "./actions";
import { FEEDBACK_CATEGORIES, feedbackSchema } from "./schemas";

export function FeedbackForm({ material, back }: { material: { id: string; title: string } | null; back: string }) {
  const [category, setCategory] = useState("");
  const [message, setMessage] = useState("");
  const [materialId, setMaterialId] = useState(material?.id ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();

  function submit(e?: React.SyntheticEvent) {
    e?.preventDefault();
    if (pending) return;
    const input = { category, message, materialId };
    const parsed = feedbackSchema.safeParse(input);
    if (!parsed.success) {
      const fe: Record<string, string> = {};
      for (const i of parsed.error.issues) fe[String(i.path[0])] ??= i.message;
      setErrors(fe); setFormError(null);
      return;
    }
    setErrors({});
    start(async () => {
      const r = await submitFeedback(input);
      if (r.ok) { setSent(true); setFormError(null); return; }
      setErrors(r.fieldErrors ?? {}); setFormError(r.error ?? null);
    });
  }

  if (sent) {
    return (
      <div role="status" className="banner-in flex flex-col items-center rounded-[24px] bg-white px-6 py-8 text-center shadow-card">
        <span className="flex size-14 items-center justify-center rounded-full bg-lime-soft text-[#2F5A20]"><Icon icon={CheckmarkCircle02Icon} size={28} className="draw" /></span>
        <h2 className="mt-4 text-lg font-semibold">Thank you — we got it</h2>
        <p className="mt-1 max-w-xs text-sm text-text-2">Your feedback is saved for the Edukate team to review. It is only visible to you and the team.</p>
        <Link href={back} className="mt-5 inline-flex h-12 items-center rounded-full bg-ink px-6 font-semibold text-white">Done</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col">
      {formError && <p role="alert" className="banner-in mb-3 rounded-2xl bg-danger-soft px-3.5 py-3 text-sm text-[#8E2F2B]">{formError} <button type="button" onClick={() => submit()} className="font-semibold underline">Retry</button></p>}
      {materialId && material && (
        <div className="mb-1 flex items-center gap-2.5 rounded-[18px] bg-white p-2.5 pl-3 shadow-card">
          <div className="min-w-0 flex-1"><p className="text-[11px] text-grey-text">About</p><p className="truncate text-sm font-semibold">{material.title}</p></div>
          <button type="button" onClick={() => setMaterialId("")} className="h-11 rounded-full px-3 text-sm font-semibold text-text-2">Remove</button>
        </div>
      )}
      <fieldset className="mt-4">
        <legend className="mb-2.5 text-sm font-semibold">What is this about?</legend>
        <div className="flex flex-col gap-2" role="radiogroup">
          {FEEDBACK_CATEGORIES.map((c) => (
            <label key={c.value} className={cn("flex min-h-[52px] cursor-pointer items-center gap-3 rounded-[18px] bg-white px-3.5 py-3 text-[15px]", category === c.value ? "border-[1.5px] border-ink" : "border-[1.5px] border-transparent shadow-card")}>
              <input type="radio" name="category" value={c.value} checked={category === c.value} onChange={() => { setCategory(c.value); setErrors((x) => ({ ...x, category: "" })); }} className="sr-only" />
              <span aria-hidden="true" className={cn("size-5 shrink-0 rounded-full", category === c.value ? "box-border border-[6px] border-ink" : "border-2 border-[#C9D2D6]")} />
              {c.label}
            </label>
          ))}
        </div>
        {errors.category && <p role="alert" className="msg-in ml-1 mt-1.5 text-[13px] text-danger">{errors.category}</p>}
      </fieldset>
      <label htmlFor="message" className="mb-2 mt-5 block text-sm font-semibold">Details</label>
      <textarea id="message" name="message" rows={4} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)}
        aria-invalid={!!errors.message} aria-describedby={errors.message ? "message-error" : undefined}
        className={cn("field-glow w-full rounded-[18px] border-[1.5px] bg-white p-3.5 text-base outline-none", errors.message ? "border-[#E5584F]" : "border-white")} />
      {errors.message && <p id="message-error" role="alert" className="msg-in ml-1 mt-1.5 text-[13px] text-danger">{errors.message}</p>}
      <p className="ml-1 mt-1.5 text-xs text-text-2">Please don’t include passwords or other private details.</p>
      <Button type="submit" loading={pending} loadingLabel="Sending" className="mt-5 w-full">Send feedback</Button>
    </form>
  );
}
