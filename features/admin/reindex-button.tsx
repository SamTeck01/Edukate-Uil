"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { reindexFromHealth } from "./buhari-actions";

export function ReindexButton({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const busy = useRef(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="flex flex-col items-end gap-1">
      <button type="button" disabled={pending} aria-label={`Re-index ${title}`} className="min-h-11 rounded-full bg-ink px-4 text-sm font-semibold text-white disabled:opacity-60"
        onClick={() => {
          if (busy.current) return;
          busy.current = true; setErr(null);
          start(async () => {
            const r = await reindexFromHealth(id);
            busy.current = false;
            if (r.ok) { toast.success(`Indexed ${r.chunks} chunks.`); router.refresh(); } else { setErr(r.error); toast.error(r.error); }
          });
        }}>{pending ? "Indexing…" : "Re-index"}</button>
      {err && <span role="alert" className="max-w-[220px] text-right text-xs text-danger">{err}</span>}
    </div>
  );
}
