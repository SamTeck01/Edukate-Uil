"use client";
import { useActionState, useState } from "react";
import { CheckmarkCircle02Icon, CircleIcon, Loading03Icon, LockPasswordIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";
import { resetAction, type ResetState } from "./actions";
import { Field } from "./field";
import { PasswordInput } from "./password-input";
import { PASSWORD_RULES, firstErrors, resetSchema } from "./schemas";

export function ResetForm() {
  const [state, formAction, pending] = useActionState<ResetState, FormData>(resetAction, { status: "idle" });
  const [clientErrors, setClientErrors] = useState<Record<string, string> | null>(null);
  const [password, setPassword] = useState("");
  const errors = clientErrors ?? (state.status === "error" ? state.fieldErrors ?? {} : {});

  function validate(e: React.FormEvent<HTMLFormElement>) {
    const parsed = resetSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
    if (!parsed.success) { e.preventDefault(); const fe = firstErrors(parsed.error); setClientErrors(fe); document.getElementById(Object.keys(fe)[0])?.focus(); }
    else setClientErrors(null);
  }

  return (
    <form action={formAction} onSubmit={validate} noValidate className="mt-6 flex flex-col gap-3.5">
      {state.status === "error" && state.formError && (
        <p role="alert" className="rounded-2xl border border-[#F6CFCD] bg-danger-soft px-3.5 py-3 text-sm text-[#8E2F2B]">{state.formError}</p>
      )}
      <div>
        <Field id="password" label="New password" icon={LockPasswordIcon} error={errors.password}>
          <PasswordInput id="password" name="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)}
            aria-invalid={!!errors.password} aria-describedby={["password-rules", errors.password && "password-error"].filter(Boolean).join(" ")} />
        </Field>
        <ul id="password-rules" aria-label="Password requirements" className="ml-1 mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold">
          {PASSWORD_RULES.map((r) => {
            const ok = r.test(password);
            return <li key={r.id} className={cn("flex items-center gap-1", ok ? "text-success" : "text-text-2")}><Icon icon={ok ? CheckmarkCircle02Icon : CircleIcon} size={14} />{r.label}<span className="sr-only">{ok ? " — met" : " — not met yet"}</span></li>;
          })}
        </ul>
      </div>
      <Field id="confirmPassword" label="Confirm new password" icon={LockPasswordIcon} error={errors.confirmPassword}>
        <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" aria-invalid={!!errors.confirmPassword} aria-describedby={errors.confirmPassword ? "confirmPassword-error" : undefined} />
      </Field>
      <button type="submit" disabled={pending} aria-busy={pending} className="btn-lime mt-1.5 flex h-14 items-center justify-center gap-2 rounded-full font-semibold disabled:opacity-70">
        {pending && <Icon icon={Loading03Icon} size={18} className="animate-spin" />}{pending ? "Saving…" : "Set new password"}
      </button>
    </form>
  );
}
