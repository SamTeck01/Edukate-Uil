import Image from "next/image";
import Link from "next/link";

// Placeholder home — the real landing page is ticket T1.1 (S01).
export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-5 text-center">
      <div className="flex items-center gap-2">
        <Image src="/logo-mark.svg" alt="" width={36} height={36} priority />
        <span className="text-3xl font-bold tracking-[-0.045em]">edukate</span>
      </div>
      <p className="text-text-2">Your materials. Your learning. Your progress.</p>
      <div className="flex gap-3">
        <Link href="/register" className="btn-lime inline-flex h-14 items-center rounded-full px-6 font-semibold text-ink">Get Started</Link>
        <Link href="/login" className="inline-flex h-14 items-center rounded-full bg-white px-6 font-semibold shadow-card">Sign in</Link>
      </div>
    </main>
  );
}
