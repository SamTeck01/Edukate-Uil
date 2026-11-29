import Link from "next/link";
import { SparklesIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { AuthFrame, AuthHeader } from "@/features/auth/auth-header";
import { LoginForm } from "@/features/auth/login-form";
import { safeNext } from "@/lib/supabase/routes";

export const metadata = { title: "Log in — edukate" };

const NOTICES: Record<string, string> = {
  link: "That link is invalid or has expired. Log in, or request a new one.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string; reset?: string; suspended?: string }> }) {
  const sp = await searchParams;
  const next = sp.next ? safeNext(sp.next) : undefined;
  return (
    <AuthFrame glowTop={40}>
      <AuthHeader back="/" showLogo={false} />
      <div className="mt-[18px] flex flex-col items-center">
        <div className="flex size-[120px] items-center justify-center rounded-full bg-lime/15">
          <div className="flex size-[84px] items-center justify-center rounded-full bg-[radial-gradient(circle_at_32%_28%,#D9FDB9,var(--lime)_62%,var(--lime-deep))] shadow-[0_14px_30px_-10px_rgba(107,209,42,0.75)]">
            <Icon icon={SparklesIcon} size={34} />
          </div>
        </div>
        <h1 className="mt-[18px] text-center text-[34px] font-medium leading-[1.05] tracking-[-0.035em]">
          Welcome<br /><span className="font-normal text-grey-text">back</span>
        </h1>
      </div>
      {sp.suspended && (
        <p role="alert" className="mt-[22px] rounded-2xl bg-[#FDECEA] px-3.5 py-3 text-sm font-semibold text-[#B42318]">This account is suspended. Contact the Edukate team if you think this is a mistake.</p>
      )}
      {sp.reset && (
        <p role="status" className="mt-[22px] rounded-2xl bg-lime-soft px-3.5 py-3 text-sm font-semibold text-success">Password updated. Log in with your new password.</p>
      )}
      <LoginForm next={next} notice={sp.error ? NOTICES[sp.error] : undefined} />
      <p className="mt-5 text-center text-sm text-text-2">
        New to Edukate? <Link href="/register" className="font-semibold text-ink">Create an account</Link>
      </p>
    </AuthFrame>
  );
}
