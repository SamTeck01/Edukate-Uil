import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { AuthFrame, AuthHeader } from "@/features/auth/auth-header";
import { ResetForm } from "@/features/auth/reset-form";
import { Steps } from "@/features/auth/steps";

export const metadata = { title: "Set a new password — edukate" };

/** Reached from the recovery email via /auth/callback, which signs the student in for this step. */
export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return (
    <AuthFrame glowTop={-400}>
      <AuthHeader back="/login" backLabel="Back to login" showLogo={false} />
      <Steps step={3} label="choose a new password" />
      <h1 className="mt-8 text-[34px] font-medium leading-[1.05] tracking-[-0.035em]">Choose a new<br /><span className="font-normal text-grey-text">password</span></h1>
      {user ? (
        <ResetForm />
      ) : (
        <div role="alert" className="mt-6 rounded-[24px] bg-white p-6 shadow-card">
          <p className="font-semibold">This reset link has expired or was already used.</p>
          <p className="mt-1 text-sm text-text-2">Reset links work once and expire after an hour.</p>
          <Link href="/forgot-password" className="mt-5 flex h-12 items-center justify-center rounded-full bg-ink font-semibold text-white">Request a new link</Link>
        </div>
      )}
    </AuthFrame>
  );
}
