"use client";
import { useActionState, useRef, useState } from "react";
import { ArrowDown01Icon, Camera01Icon, UserIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/features/auth/field";
import { LEVELS } from "@/features/auth/schemas";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { updateProfile, type FormState } from "./actions";
import { Avatar } from "./avatar";
import { AVATAR_MAX_BYTES, AVATAR_TYPES } from "./schemas";

type Props = { userId: string; fullName: string; avatarUrl: string | null; departmentId: string | null; level: number | null; departments: { id: string; name: string }[] };

export function EditProfileForm({ userId, fullName, avatarUrl, departmentId, level, departments }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfile, { status: "idle" });
  const [preview, setPreview] = useState<string | null>(avatarUrl);
  const [avatarPath, setAvatarPath] = useState("");
  const [removed, setRemoved] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const e = state.status === "error" ? state.fieldErrors ?? {} : {};
  const chevron = <Icon icon={ArrowDown01Icon} size={16} className="pointer-events-none -ml-6 shrink-0" />;

  async function onFile(file: File | undefined) {
    setAvatarError(null);
    if (!file) return;
    if (!(AVATAR_TYPES as readonly string[]).includes(file.type)) return setAvatarError("Use a JPG, PNG or WebP image.");
    if (file.size > AVATAR_MAX_BYTES) return setAvatarError("Use an image under 2 MB.");
    setUploading(true);
    const ext = file.type.split("/")[1];
    const path = `${userId}/avatar-${Date.now()}.${ext}`;
    // The bucket re-checks type + size server-side and RLS limits writes to the student's own folder.
    const { error } = await createClient().storage.from("avatars").upload(path, file, { contentType: file.type, upsert: false });
    setUploading(false);
    if (error) return setAvatarError("We couldn’t upload that picture. Try again.");
    setAvatarPath(path);
    setRemoved(false);
    setPreview(URL.createObjectURL(file));
  }

  return (
    <form action={action} className="flex flex-col gap-3.5">
      {state.status === "error" && state.formError && <p role="alert" className="banner-in rounded-2xl bg-danger-soft px-3.5 py-3 text-sm text-[#8E2F2B]">{state.formError}</p>}

      <div className="flex items-center gap-4 rounded-[24px] bg-white p-4 shadow-card">
        <Avatar name={fullName} url={removed ? null : preview} size={72} />
        <div className="flex flex-1 flex-wrap gap-2">
          <input ref={fileRef} type="file" accept={AVATAR_TYPES.join(",")} className="sr-only" id="avatar" onChange={(ev) => onFile(ev.target.files?.[0])} />
          <Button type="button" variant="ink" size="sm" loading={uploading} loadingLabel="Uploading" onClick={() => fileRef.current?.click()}>
            <Icon icon={Camera01Icon} size={16} />{preview && !removed ? "Change photo" : "Add photo"}
          </Button>
          {preview && !removed && <Button type="button" variant="white" size="sm" onClick={() => { setRemoved(true); setAvatarPath(""); }}>Remove</Button>}
          <p className="w-full text-xs text-text-2">Optional · JPG, PNG or WebP, up to 2 MB</p>
          {avatarError && <p role="alert" className="msg-in w-full text-[13px] text-danger">{avatarError}</p>}
        </div>
      </div>
      <input type="hidden" name="avatarPath" value={avatarPath} />
      <input type="hidden" name="removeAvatar" value={removed ? "1" : ""} />

      <Field id="fullName" label="Full name" icon={UserIcon} error={e.fullName}>
        <input id="fullName" name="fullName" defaultValue={fullName} autoComplete="name" required aria-invalid={!!e.fullName} aria-describedby={e.fullName ? "fullName-error" : undefined} className={inputClass} />
      </Field>
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <Field id="departmentId" label="Department" error={e.departmentId} trailing={chevron}>
          <select id="departmentId" name="departmentId" defaultValue={departmentId ?? ""} required aria-invalid={!!e.departmentId} className={cn(inputClass, "-mx-1 h-full appearance-none pr-6")}>
            <option value="" disabled>Select your department</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </Field>
        <Field id="level" label="Level" error={e.level} trailing={chevron}>
          <select id="level" name="level" defaultValue={level ?? ""} required aria-invalid={!!e.level} className={cn(inputClass, "-mx-1 h-full appearance-none pr-6")}>
            <option value="" disabled>Select your level</option>
            {LEVELS.map((l) => <option key={l} value={l}>{l} level</option>)}
          </select>
        </Field>
      </div>
      <Button type="submit" loading={pending} loadingLabel="Saving" disabled={uploading} className="mt-2">Save changes</Button>
    </form>
  );
}
