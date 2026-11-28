import Link from "next/link";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";

export function BackHeader({ title, back = "/profile" }: { title: string; back?: string }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <Link href={back} aria-label="Back to profile" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white shadow-card"><Icon icon={ArrowLeft01Icon} /></Link>
      <h1 className="text-[28px] font-medium tracking-[-0.03em]">{title}</h1>
    </div>
  );
}
