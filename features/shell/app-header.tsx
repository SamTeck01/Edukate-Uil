import Image from "next/image";
import Link from "next/link";
import { Notification01Icon, UserGroupIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";

/** Shared top bar: logo (mobile only — the sidebar shows it on desktop), community link, notifications bell. */
export function AppHeader() {
  return (
    <header className="flex items-center justify-between gap-3">
      <Link href="/dashboard" className="flex min-h-11 items-center gap-2 lg:invisible" aria-label="edukate home">
        <Image src="/logo-mark.svg" alt="" width={28} height={28} />
        <span className="text-xl font-bold tracking-[-0.045em]">edukate</span>
      </Link>
      <div className="flex gap-2">
        <Link href="/community" aria-label="Community" className="flex size-11 items-center justify-center rounded-full bg-white shadow-card">
          <Icon icon={UserGroupIcon} />
        </Link>
        {/* Bell is a placeholder until S20 Notifications (T5.1) adds the unread dot. */}
        <Link href="/notifications" aria-label="Notifications" className="flex size-11 items-center justify-center rounded-full bg-white shadow-card">
          <Icon icon={Notification01Icon} />
        </Link>
      </div>
    </header>
  );
}
