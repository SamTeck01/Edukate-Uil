"use client";
import { useActionState } from "react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { Button } from "@/components/ui/button";
import { MATERIAL_TYPE } from "@/features/materials/labels";
import { cn } from "@/lib/utils";
import { resubmitUpload, type EditState } from "./actions";

type Props = {
  m: { id: string; title: string; courseId: string; type: string; session: string | null; description: string | null; downloadAllowed: boolean; status: string; feedback: string | null };
  courses: { id: string; code: string; title: string }[];
};

export function EditUploadForm({ m, courses }: Props) {
  const [state, action, pending] = useActionState<EditState, FormData>(resubmitUpload, { status: "idle" });
  const e = state.status === "error" ? state.fieldErrors ?? {} : {};
  const box = (err?: string) => cn("field-glow relative flex h-[54px] items-center rounded-[18px] border-[1.5px] bg-white shadow-field", err ? "border-[#E5584F]" : "border-white");
  const lbl = "mb-1.5 ml-1 block text-[13px] font-semibold";
  const msg = (k: string) => e[k] && <p className="msg-in ml-1 mt-1.5 text-[13px] text-danger">{e[k]}</p>;
  return (
    <form action={action} className="flex flex-col gap-3.5">
      <input type="hidden" name="id" value={m.id} />
      {m.feedback && <p className="rounded-2xl bg-[#FFF8EC] p-3.5 text-sm text-text-4"><b className="font-semibold text-ink">Reviewer:</b> {m.feedback}</p>}
      {state.status === "error" && state.formError && <p role="alert" className="banner-in rounded-2xl bg-danger-soft px-3.5 py-3 text-sm text-[#8E2F2B]">{state.formError}</p>}
      <div><label htmlFor="title" className={lbl}>Title</label><div className={box(e.title)}><input id="title" name="title" defaultValue={m.title} className="h-full w-full bg-transparent px-4 text-base outline-none" /></div>{msg("title")}</div>
      <div><label htmlFor="courseId" className={lbl}>Course</label><div className={box(e.courseId)}>
        <select id="courseId" name="courseId" defaultValue={m.courseId} className="h-full w-full appearance-none bg-transparent pl-4 pr-9 text-base outline-none">{courses.map((c) => <option key={c.id} value={c.id}>{c.code} · {c.title}</option>)}</select>
        <Icon icon={ArrowDown01Icon} size={16} className="pointer-events-none absolute right-4" /></div>{msg("courseId")}</div>
      <div><label htmlFor="materialType" className={lbl}>Material type</label><div className={box(e.materialType)}>
        <select id="materialType" name="materialType" defaultValue={m.type} className="h-full w-full appearance-none bg-transparent pl-4 pr-9 text-base outline-none">{Object.entries(MATERIAL_TYPE).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
        <Icon icon={ArrowDown01Icon} size={16} className="pointer-events-none absolute right-4" /></div>{msg("materialType")}</div>
      <div><label htmlFor="academicSession" className={lbl}>Academic session (optional)</label><div className={box(e.academicSession)}><input id="academicSession" name="academicSession" defaultValue={m.session ?? ""} placeholder="2025/2026" className="h-full w-full bg-transparent px-4 text-base outline-none" /></div>{msg("academicSession")}</div>
      <div><label htmlFor="description" className={lbl}>Description (optional)</label><textarea id="description" name="description" rows={3} maxLength={1000} defaultValue={m.description ?? ""} className="field-glow w-full rounded-[18px] border-[1.5px] border-white bg-white p-3.5 text-base shadow-field outline-none" />{msg("description")}</div>
      <label className="flex items-center justify-between rounded-[18px] bg-white px-4 py-3 shadow-field">
        <span className="text-sm font-semibold">Allow downloads</span>
        <input type="checkbox" name="downloadAllowed" defaultChecked={m.downloadAllowed} className="size-5 accent-ink" />
      </label>
      <Button type="submit" loading={pending} loadingLabel="Resubmitting" className="mt-2">{m.status === "pending" ? "Save changes" : "Resubmit for review"}</Button>
    </form>
  );
}
