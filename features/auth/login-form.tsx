"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { Cancel01Icon, Loading03Icon, LockPasswordIcon, Mail01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { loginAction, type LoginState } from "./actions";
import { Field, inputClass } from "./field";
import { PasswordInput } from "./password-input";
import { firstErrors, loginSchema } from "./schemas";

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(loginAction, { status: "idle" });
  const [clientErrors, setClientErrors] = useState<Record<string, string> | null>(null);
  const errors = clientErrors ?? (state.status === "error" ? state.fieldErrors ?? {} : {});
  const formError = state.status === "error" ? state.formError : notice;

  function validate(e: React.FormEvent<HTMLFormElement>) {
    const parsed = loginSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!parsed.success) {
      e.preventDefault();
      const fe = firstErrors(parsed.error);
      setClientErrors(fe);
      document.getElementById(Object.keys(fe)[0])?.focus();
    } else setClientErrors(null);
  }

  return (
    <>
      {formError && (
        <div role="alert" className="mt-[22px] flex items-center gap-2.5 rounded-2xl border border-[#F6CFCD] bg-danger-soft px-3.5 py-3 text-sm text-[#8E2F2B]">
          <Icon icon={Cancel01Icon} size={17} className="shrink-0 text-danger" />{formError}
        </div>
      )}
      <form action={formAction} onSubmit={validate} noValidate className="mt-3.5 flex flex-col gap-3.5">
        {next && <input type="hidden" name="next" value={next} />}
        <Field id="email" label="Email address" icon={Mail01Icon} error={errors.email}>
          <input id="email" name="email" type="email" inputMode="email" autoComplete="email" defaultValue={state.status === "error" ? state.email : ""}
            aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} className={inputClass} />
        </Field>
        <Field id="password" label="Password" icon={LockPasswordIcon} error={errors.password}
          labelAside={<Link href="/forgot-password" className="mr-1 inline-flex min-h-11 items-center text-[13px] font-semibold text-success -mt-3 -mb-3">Forgot password?</Link>}>
          <PasswordInput id="password" name="password" autoComplete="current-password"
            aria-invalid={!!errors.password} aria-describedby={errors.password ? "password-error" : undefined} />
        </Field>
        <button type="submit" disabled={pending} aria-busy={pending}
          className="mt-1.5 flex h-14 items-center justify-center gap-2 rounded-full bg-ink text-base font-semibold text-white disabled:opacity-70">
          {pending && <Icon icon={Loading03Icon} size={18} className="animate-spin" />}
          {pending ? "Logging in…" : "Log in"}
        </button>
      </form>
    </>
  );
}
