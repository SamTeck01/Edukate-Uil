"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { firstErrors, loginSchema, registerSchema } from "./schemas";
import { safeNext } from "@/lib/supabase/routes";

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

export type LoginState =
  | { status: "idle" }
  | { status: "error"; fieldErrors?: Record<string, string>; formError?: string; email?: string };

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return { status: "error", fieldErrors: firstErrors(parsed.error), email: raw.email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    // Only reachable with the right password, so it doesn't reveal whether an email is registered.
    if (error.code === "email_not_confirmed") {
      return { status: "error", formError: "Verify your email first — open the link we sent you, then log in.", email: parsed.data.email };
    }
    if (error.status === 429) return { status: "error", formError: "Too many attempts. Please wait a minute and try again.", email: parsed.data.email };
    if (error.status && error.status >= 500) return { status: "error", formError: "We couldn’t log you in right now. Please try again.", email: parsed.data.email };
    return { status: "error", formError: "Email or password is incorrect.", email: parsed.data.email };
  }
  redirect(safeNext(raw.next));
}
