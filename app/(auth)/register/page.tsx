import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { AuthFrame, AuthHeader } from "@/features/auth/auth-header";
import { RegisterForm } from "@/features/auth/register-form";

export const metadata = { title: "Create account — edukate" };

export default async function RegisterPage() {
  const supabase = await createClient();
  const { data: departments, error } = await supabase.from("departments").select("id, name").order("name");

  return (
    <AuthFrame>
      <AuthHeader back="/" />
      <h1 className="mt-7 text-[36px] font-medium leading-[1.05] tracking-[-0.035em]">
        Create your<br /><span className="font-normal text-grey-text">study</span> account
      </h1>
      <p className="mt-2 text-text-2">It takes about a minute.</p>
      {error || !departments ? (
        <p role="alert" className="mt-6 rounded-2xl bg-danger-soft p-4 text-sm text-[#8E2F2B]">
          We couldn’t load the department list. <Link href="/register" className="font-semibold underline">Try again</Link>
        </p>
      ) : (
        <RegisterForm departments={departments} />
      )}
      <p className="mt-[18px] text-center text-sm text-text-2">
        Already have an account? <Link href="/login" className="font-semibold text-ink">Log in</Link>
      </p>
    </AuthFrame>
  );
}
