import Link from "next/link";
import { Logo } from "@/components/ui/logo";

/** Simple shell for About / Privacy / Terms. */
export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl px-4 pb-16 pt-6 sm:px-6">
      <Link href="/" aria-label="edukate home" className="inline-flex min-h-11 items-center"><Logo size={26} /></Link>
      <h1 className="mt-8 text-[clamp(32px,5vw,44px)] font-medium tracking-[-0.04em]">{title}</h1>
      <div className="mt-6 space-y-4 text-text-3 [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-ink">{children}</div>
      <p className="mt-10"><Link href="/" className="font-semibold text-success underline">Back to home</Link></p>
    </div>
  );
}
