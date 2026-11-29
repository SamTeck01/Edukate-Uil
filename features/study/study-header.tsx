import Link from "next/link";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";

export function StudyHeader({ materialId, kicker, title }: { materialId: string; kicker: string; title: string }) {
  return (
    <div className="mb-4 flex items-center gap-2.5">
      <Link href={`/materials/${materialId}`} aria-label="Back to material" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white shadow-card"><Icon icon={ArrowLeft01Icon} /></Link>
      <div className="min-w-0 flex-1"><p className="text-xs text-text-2">{kicker}</p><h1 className="truncate text-base font-semibold">{title}</h1></div>
    </div>
  );
}

/** Material not yet readable by Buhari (pending / processing / failed / scanned). */
export function notReadyCopy(status: string) {
  if (status === "unsupported") return { title: "Can’t make this from a scan", description: "This file has no readable text (it looks scanned), so Buhari can’t build study tools from it." };
  if (status === "failed") return { title: "Couldn’t read this material", description: "Buhari had trouble reading this file. Staff have been able to retry it from the admin library." };
  return { title: "Still being prepared", description: "Buhari is still reading this material. Check back in a few minutes." };
}
