"use client";
import { useActionState } from "react";
import { ArrowDown01Icon, Loading03Icon, UserIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { Field, inputClass } from "@/features/auth/field";
import { LEVELS } from "@/features/auth/schemas";
import { cn } from "@/lib/utils";
import { saveProfileStep, type ProfileStepState } from "./actions";

type Props = { fullName: string; departmentId: string | null; level: number | null; departments: { id: string; name: string }[] };

export function ProfileStep({ fullName, departmentId, level, departments }: Props) {
  const [state, action, pending] = useActionState<ProfileStepState, FormData>(saveProfileStep, { status: "idle" });
  const e = state.status === "error" ? state.fieldErrors ?? {} : {};
  const chevron = <Icon icon={ArrowDown01Icon} size={16} className="pointer-events-none -ml-6 shrink-0" />;
  return (
    <form action={action} className="mt-6 flex flex-col gap-3.5">
      {state.status === "error" && state.formError && <p role="alert" className="rounded-2xl bg-danger-soft px-3.5 py-3 text-sm text-[#8E2F2B]">{state.formError}</p>}
      <Field id="fullName" label="Full name" icon={UserIcon} error={e.fullName}>
        <input id="fullName" name="fullName" defaultValue={fullName} autoComplete="name" required aria-invalid={!!e.fullName} aria-describedby={e.fullName ? "fullName-error" : undefined} className={inputClass} />
      </Field>
      <Field id="departmentId" label="Department" error={e.departmentId} trailing={chevron}>
        <select id="departmentId" name="departmentId" defaultValue={departmentId ?? ""} required aria-invalid={!!e.departmentId} aria-describedby={e.departmentId ? "departmentId-error" : undefined} className={cn(inputClass, "-mx-1 h-full appearance-none pr-6")}>
          <option value="" disabled>Select your department</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </Field>
      <Field id="level" label="Level" error={e.level} trailing={chevron}>
        <select id="level" name="level" defaultValue={level ?? ""} required aria-invalid={!!e.level} aria-describedby={e.level ? "level-error" : undefined} className={cn(inputClass, "-mx-1 h-full appearance-none pr-6")}>
          <option value="" disabled>Select your level</option>
          {LEVELS.map((l) => <option key={l} value={l}>{l} level</option>)}
        </select>
      </Field>
      <button type="submit" disabled={pending} aria-busy={pending} className="btn-lime mt-2 flex h-14 items-center justify-center gap-2 rounded-full font-semibold disabled:opacity-70">
        {pending && <Icon icon={Loading03Icon} size={18} className="animate-spin" />}{pending ? "Saving…" : "Continue"}
      </button>
    </form>
  );
}
