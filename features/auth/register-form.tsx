"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { ArrowDown01Icon, CheckmarkCircle02Icon, CircleIcon, LockPasswordIcon, Mail01Icon, MailOpen01Icon, UserIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { registerAction, type RegisterState } from "./actions";
import { Field, inputClass } from "./field";
import { PasswordInput } from "./password-input";
import { LEVELS, PASSWORD_RULES, firstErrors, registerSchema } from "./schemas";

type Dept = { id: string; name: string };

export function RegisterForm({ departments }: { departments: Dept[] }) {
  const [state, formAction, pending] = useActionState<RegisterState, FormData>(registerAction, { status: "idle" });
  const [clientErrors, setClientErrors] = useState<Record<string, string> | null>(null);
  const [shake, setShake] = useState(0);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  if (state.status === "verify") return <VerifyNotice email={state.email} />;

  const serverErrors = state.status === "error" ? state.fieldErrors ?? {} : {};
  const errors = clientErrors ?? serverErrors;
  const values = state.status === "error" ? state.values ?? {} : {};
  const err = (k: string) => errors[k];
  const describe = (k: string) => (err(k) ? `${k}-error` : undefined);

  function validate(e: React.FormEvent<HTMLFormElement>) {
    const parsed = registerSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!parsed.success) {
      e.preventDefault();
      const fe = firstErrors(parsed.error);
      setClientErrors(fe); setShake((n) => n + 1);
      document.getElementById(Object.keys(fe)[0])?.focus();
    } else {
      setClientErrors(null);
    }
  }

  const matches = confirm.length > 0 && confirm === password;

  return (
    <form action={formAction} onSubmit={validate} noValidate className="mt-6 flex flex-col gap-3.5">
      {state.status === "error" && state.formError && (
        <p role="alert" className="banner-in rounded-2xl border border-[#F6CFCD] bg-danger-soft px-3.5 py-3 text-sm text-[#8E2F2B]">{state.formError}</p>
      )}

      <Field shake={shake} id="fullName" label="Full name" icon={UserIcon} error={err("fullName")}>
        <input id="fullName" name="fullName" autoComplete="name" defaultValue={values.fullName} aria-invalid={!!err("fullName")} aria-describedby={describe("fullName")} className={inputClass} />
      </Field>

      <Field shake={shake} id="email" label="Email address" icon={Mail01Icon} error={err("email")}>
        <input id="email" name="email" type="email" inputMode="email" autoComplete="email" defaultValue={values.email} aria-invalid={!!err("email")} aria-describedby={describe("email")} className={inputClass} />
      </Field>

      <div>
        <Field shake={shake} id="password" label="Password" icon={LockPasswordIcon} error={err("password")}>
          <PasswordInput id="password" name="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!err("password")} aria-describedby={["password-rules", describe("password")].filter(Boolean).join(" ")} />
        </Field>
        <ul id="password-rules" aria-label="Password requirements" className="ml-1 mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold">
          {PASSWORD_RULES.map((r) => {
            const ok = r.test(password);
            return (
              <li key={r.id} className={cn("flex items-center gap-1", ok ? "text-success" : "text-text-2")}>
                <Icon key={String(ok)} icon={ok ? CheckmarkCircle02Icon : CircleIcon} size={14} className={ok ? "draw" : undefined} />
                {r.label}<span className="sr-only">{ok ? " — met" : " — not met yet"}</span>
              </li>
            );
          })}
        </ul>
      </div>

      <Field shake={shake} id="confirmPassword" label="Confirm password" icon={LockPasswordIcon} error={err("confirmPassword")}
        trailing={matches ? <span className="flex items-center gap-1 text-xs font-semibold text-success"><Icon icon={CheckmarkCircle02Icon} size={15} />Match</span> : null}>
        <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-invalid={!!err("confirmPassword")} aria-describedby={describe("confirmPassword")} />
      </Field>

      <div className="grid grid-cols-2 gap-2.5">
        <Field shake={shake} id="departmentId" label="Department" error={err("departmentId")}
          trailing={<Icon icon={ArrowDown01Icon} size={16} className="pointer-events-none -ml-6 shrink-0" />}>
          <select id="departmentId" name="departmentId" defaultValue={values.departmentId ?? ""} aria-invalid={!!err("departmentId")} aria-describedby={describe("departmentId")} className={cn(inputClass, "-mx-1 h-full w-full appearance-none truncate pr-5 text-[15px]")}>
            <option value="" disabled>Select</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </Field>
        <Field shake={shake} id="level" label="Level" error={err("level")}
          trailing={<Icon icon={ArrowDown01Icon} size={16} className="pointer-events-none -ml-6 shrink-0" />}>
          <select id="level" name="level" defaultValue={values.level ?? ""} aria-invalid={!!err("level")} aria-describedby={describe("level")} className={cn(inputClass, "-mx-1 h-full w-full appearance-none pr-5 text-[15px]")}>
            <option value="" disabled>Select</option>
            {LEVELS.map((l) => <option key={l} value={l}>{l} level</option>)}
          </select>
        </Field>
      </div>

      <div>
        <label className="mt-0.5 flex items-start gap-2.5 text-sm text-text-4">
          <input type="checkbox" id="terms" name="terms" aria-invalid={!!err("terms")} aria-describedby={describe("terms")} className="mt-0.5 size-[22px] shrink-0 accent-ink" />
          <span>I agree to the <Link href="/terms" className="font-semibold text-ink underline">Terms of use</Link> and <Link href="/privacy" className="font-semibold text-ink underline">Privacy policy</Link></span>
        </label>
        {err("terms") && <p id="terms-error" className="ml-1 mt-1.5 text-[13px] text-danger">{err("terms")}</p>}
      </div>

      <Button type="submit" loading={pending} loadingLabel="Creating account" className="mt-1.5">Create account</Button>
    </form>
  );
}

function VerifyNotice({ email }: { email: string }) {
  return (
    <div role="status" className="mt-8 flex flex-col items-center rounded-[28px] bg-white px-6 py-7 text-center shadow-card">
      <span className="flex size-24 items-center justify-center rounded-full bg-lime-soft text-success"><Icon icon={MailOpen01Icon} size={42} /></span>
      <h2 className="mt-5 text-[28px] font-medium leading-tight tracking-[-0.03em]">Check your email</h2>
      <p className="mt-2.5 max-w-[290px] text-text-3">We sent a link to <b className="font-semibold text-ink">{email}</b>. Open it to verify your account and continue to set up your courses.</p>
      <Link href="/login" className="mt-6 flex h-14 w-full items-center justify-center rounded-full bg-ink font-semibold text-white">Go to login</Link>
    </div>
  );
}
