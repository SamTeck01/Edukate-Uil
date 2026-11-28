"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { firstErrors, registerSchema } from "./schemas";

export type RegisterState =
  | { status: "idle" }
  | { status: "error"; fieldErrors?: Record<string, string>; formError?: string; values?: Record<string, string> }
  | { status: "verify"; email: string };

export async function registerAction(_prev: RegisterState, formData: FormData): Promise<RegisterState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  // Never echo passwords back to the client.
  const values = { fullName: raw.fullName ?? "", email: raw.email ?? "", departmentId: raw.departmentId ?? "", level: raw.level ?? "" };

  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) return { status: "error", fieldErrors: firstErrors(parsed.error), values };
  const { fullName, email, password, departmentId, level } = parsed.data;

  const supabase = await createClient();
  const { data: dept } = await supabase.from("departments").select("id").eq("id", departmentId).maybeSingle();
  if (!dept) return { status: "error", fieldErrors: { departmentId: "Choose your department" }, values };

  const h = await headers();
  const origin = h.get("origin") ?? `https://${h.get("host")}`;
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, department_id: departmentId, level: String(level) },
      emailRedirectTo: `${origin}/auth/callback?next=/onboarding`,
    },
  });

  if (error) {
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      return { status: "error", fieldErrors: { email: "An account with this email already exists. Log in instead." }, values };
    }
    if (error.code === "email_address_invalid") {
      return { status: "error", fieldErrors: { email: "This email address can’t receive mail. Use another one." }, values };
    }
    if (error.code === "weak_password") return { status: "error", fieldErrors: { password: "Choose a stronger password" }, values };
    if (error.status === 429) return { status: "error", formError: "Too many attempts. Please wait a minute and try again.", values };
    return { status: "error", formError: "We couldn’t create your account. Please try again.", values };
  }

  // With email confirmation on, Supabase hides duplicates by returning a user with no identities.
  if (data.user && data.user.identities?.length === 0) {
    return { status: "error", fieldErrors: { email: "An account with this email already exists. Log in instead." }, values };
  }

  if (data.session) redirect("/onboarding"); // confirmation off → signed in now
  return { status: "verify", email };
}
