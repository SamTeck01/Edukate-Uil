"use client";
import { useActionState, useState } from "react";
import { CheckmarkCircle02Icon, CircleIcon, LockPasswordIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { Field } from "@/features/auth/field";
import { PasswordInput } from "@/features/auth/password-input";
import { PASSWORD_RULES, firstErrors } from "@/features/auth/schemas";
import { cn } from "@/lib/utils";
import { changePassword, type FormState } from "./actions";
import { changePasswordSchema } from "./schemas";

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(changePassword, { status: "idle" });
  const [clientErrors, setClientErrors] = useState<Record<string, string> | null>(null);
  const [shake, setShake] = useState(0);
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState(""); // controlled so a failed attempt doesn't wipe them
  const e = clientErrors ?? (state.status === "error" ? state.fieldErrors ?? {} : {});

  function validate(ev: React.FormEvent<HTMLFormElement>) {
    const parsed = changePasswordSchema.safeParse(Object.fromEntries(new FormData(ev.currentTarget)));
    if (!parsed.success) { ev.preventDefault(); const fe = firstErrors(parsed.error); setClientErrors(fe); setShake((n) => n + 1); document.getElementById(Object.keys(fe)[0])?.focus(); }
    else setClientErrors(null);
  }

  return (
    <form action={action} onSubmit={validate} noValidate className="flex flex-col gap-3.5">
      {state.status === "error" && state.formError && <p role="alert" className="banner-in rounded-2xl bg-danger-soft px-3.5 py-3 text-sm text-[#8E2F2B]">{state.formError}</p>}
      <Field shake={shake} id="currentPassword" label="Current password" icon={LockPasswordIcon} error={e.currentPassword}>
        <PasswordInput id="currentPassword" name="currentPassword" autoComplete="current-password" aria-invalid={!!e.currentPassword} aria-describedby={e.currentPassword ? "currentPassword-error" : undefined} />
      </Field>
      <div>
        <Field shake={shake} id="password" label="New password" icon={LockPasswordIcon} error={e.password}>
          <PasswordInput id="password" name="password" autoComplete="new-password" value={pw} onChange={(ev) => setPw(ev.target.value)} aria-invalid={!!e.password} aria-describedby={["password-rules", e.password && "password-error"].filter(Boolean).join(" ")} />
        </Field>
        <ul id="password-rules" aria-label="Password requirements" className="ml-1 mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold">
          {PASSWORD_RULES.map((r) => {
            const ok = r.test(pw);
            return <li key={r.id} className={cn("flex items-center gap-1", ok ? "text-success" : "text-text-2")}><Icon key={String(ok)} icon={ok ? CheckmarkCircle02Icon : CircleIcon} size={14} className={ok ? "draw" : undefined} />{r.label}<span className="sr-only">{ok ? " — met" : " — not met yet"}</span></li>;
          })}
        </ul>
      </div>
      <Field shake={shake} id="confirmPassword" label="Confirm new password" icon={LockPasswordIcon} error={e.confirmPassword}>
        <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" value={confirm} onChange={(ev) => setConfirm(ev.target.value)} aria-invalid={!!e.confirmPassword} aria-describedby={e.confirmPassword ? "confirmPassword-error" : undefined} />
      </Field>
      <Button type="submit" loading={pending} loadingLabel="Saving" className="mt-2">Change password</Button>
    </form>
  );
}
