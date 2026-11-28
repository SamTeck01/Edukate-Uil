import Link from "next/link";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { Logo } from "@/components/ui/logo";

export function AuthHeader({ back = "/", backLabel = "Back", showLogo = true }: { back?: string; backLabel?: string; showLogo?: boolean }) {
  return (
    <header className="flex items-center justify-between">
      <Link href={back} aria-label={backLabel} className="flex size-11 items-center justify-center rounded-full bg-white shadow-card">
        <Icon icon={ArrowLeft01Icon} />
      </Link>
      {showLogo && <Logo size={28} />}
      <span className="w-11" />
    </header>
  );
}

/** Mobile-first auth page frame with the lime glow from the artboards. */
export function AuthFrame({ children, glowTop = -200 }: { children: React.ReactNode; glowTop?: number }) {
  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 -ml-[240px] size-[480px] rounded-full bg-[radial-gradient(circle,rgba(136,239,68,0.3),rgba(136,239,68,0)_65%)]" style={{ top: glowTop }} />
      <main className="relative mx-auto max-w-[440px] px-5 pb-10 pt-8 sm:pt-12">{children}</main>
    </div>
  );
}
