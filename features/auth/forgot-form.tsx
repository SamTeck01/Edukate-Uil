"use client";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { Loading03Icon, Mail01Icon, MailOpen01Icon, Shield01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { forgotAction, type ForgotState } from "./actions";
import { Field, inputClass } from "./field";
import { firstErrors, forgotSchema } from "./schemas";
import { Steps } from "./steps";

const COOLDOWN = 60;

export function ForgotForm({ notice }: { notice?: string }) {
  const [state, formAction, pending] = useActionState<ForgotState, FormData>(forgotAction, { status: "idle" });
  const [clientErrors, setClientErrors] = useState<Record<string, string> | null>(null);
  const errors = clientErrors ?? (state.status === "error" ? state.fieldErrors ?? {} : {});

  if (state.status === "sent") return <Sent email={state.email} resend={formAction} pending={pending} />;

  function validate(e: React.FormEvent<HTMLFormElement>) {
    const parsed = forgotSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!parsed.success) { e.preventDefault(); setClientErrors(firstErrors(parsed.error)); document.getElementById("email")?.focus(); }
    else setClientErrors(null);
  }
  const formError = state.status === "error" ? state.formError : notice;

  return (
    <>
      <Steps step={1} label="enter your email" />
      <h1 className="mt-8 text-[34px] font-medium leading-[1.05] tracking-[-0.035em]">Reset your<br /><span className="font-normal text-grey-text">password</span></h1>
      <p className="mt-2 text-text-2">Enter the email you registered with and we’ll send you a link to set a new password.</p>
      {formError && <p role="alert" className="mt-5 rounded-2xl border border-[#F6CFCD] bg-danger-soft px-3.5 py-3 text-sm text-[#8E2F2B]">{formError}</p>}
      <form action={formAction} onSubmit={validate} noValidate className="mt-5 flex flex-col gap-3.5">
        <Field id="email" label="Email address" icon={Mail01Icon} error={errors.email}>
          <input id="email" name="email" type="email" inputMode="email" autoComplete="email" defaultValue={state.status === "error" ? state.email : ""}
            aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} className={inputClass} />
        </Field>
        <button type="submit" disabled={pending} aria-busy={pending} className="mt-1.5 flex h-14 items-center justify-center gap-2 rounded-full bg-ink font-semibold text-white disabled:opacity-70">
          {pending && <Icon icon={Loading03Icon} size={18} className="animate-spin" />}{pending ? "Sending…" : "Send reset link"}
        </button>
      </form>
      <p className="mt-[22px] text-center text-sm"><Link href="/login" className="font-semibold">Back to login</Link></p>
    </>
  );
}

function Sent({ email, resend, pending }: { email: string; resend: (fd: FormData) => void; pending: boolean }) {
  const [left, setLeft] = useState(COOLDOWN);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  return (
    <>
      <Steps step={2} label="check your email" />
      <div role="status" className="mt-10 flex flex-col items-center rounded-[28px] bg-white px-[22px] py-7 text-center shadow-card">
        <span className="flex size-24 items-center justify-center rounded-full bg-lime-soft text-success"><Icon icon={MailOpen01Icon} size={42} /></span>
        <h1 className="mt-5 text-[28px] font-medium leading-[1.1] tracking-[-0.03em]">Check your email</h1>
        <p className="mt-2.5 max-w-[290px] text-text-3">If an account exists for <b className="font-semibold text-ink">{email}</b>, we’ve sent a link to reset your password. It expires in 1 hour and works once.</p>
        <form action={(fd) => { resend(fd); setLeft(COOLDOWN); }} className="mt-4 text-sm text-text-2">
          <input type="hidden" name="email" value={email} />
          Didn’t get it?{" "}
          {left > 0 ? (
            <span className="font-semibold text-grey-text">Resend in 0:{String(left).padStart(2, "0")}</span>
          ) : (
            <button type="submit" disabled={pending} className="min-h-11 font-semibold text-ink underline">Resend link</button>
          )}
        </form>
      </div>
      <div className="mt-[22px] flex gap-2.5 rounded-[18px] bg-white/55 p-3.5 text-[13px] text-text-3">
        <Icon icon={Shield01Icon} size={18} className="shrink-0" />
        <span>Check your spam folder too. We’ll never ask for your password by email.</span>
      </div>
      <p className="mt-[22px] text-center text-sm"><Link href="/login" className="font-semibold">Back to login</Link></p>
    </>
  );
}
