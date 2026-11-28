"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Notification01Icon, SparklesIcon, UserGroupIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { Logo } from "@/components/ui/logo";

const circle = "flex size-11 items-center justify-center rounded-full bg-white shadow-card";

/**
 * Shared top bar. On Home it shows the "Hello, <name>" pill + Ask Buhari (artboard "06 Dashboard");
 * elsewhere the logo (mobile) + community link. The bell is a placeholder until S20 (T5.1).
 */
export function AppHeader({ firstName }: { firstName: string }) {
  const home = usePathname() === "/dashboard";
  return (
    <header className="flex items-center justify-between gap-3">
      {home ? (
        <Link href="/profile" className="flex min-h-11 items-center gap-2 rounded-full bg-white py-[5px] pl-[5px] pr-3 text-sm shadow-card">
          <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-full bg-[#D6E6CC] text-[13px] font-bold text-[#2F5A20]">{firstName[0]?.toUpperCase()}</span>
          Hello, <b className="font-semibold">{firstName}</b>
        </Link>
      ) : (
        <Link href="/dashboard" className="flex min-h-11 items-center lg:invisible" aria-label="edukate home"><Logo size={28} /></Link>
      )}
      <div className="flex gap-2">
        {home ? (
          <Link href="/buhari" aria-label="Ask Buhari" className="flex size-11 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#C8FA9E,var(--lime)_70%)] shadow-[0_8px_18px_-8px_rgba(107,209,42,0.9)]"><Icon icon={SparklesIcon} /></Link>
        ) : (
          <Link href="/community" aria-label="Community" className={circle}><Icon icon={UserGroupIcon} /></Link>
        )}
        <Link href="/notifications" aria-label="Notifications" className={circle}><Icon icon={Notification01Icon} /></Link>
      </div>
    </header>
  );
}
