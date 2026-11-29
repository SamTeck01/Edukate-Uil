import { createServerClient } from "@supabase/ssr";
import type { BrowserContext } from "@playwright/test";

export type TestAccount = "student" | "student2" | "admin";

/** Test-only accounts (see .env.example). "admin" has role=admin; the students are plain students. */
export function account(which: TestAccount = "student") {
  const e = process.env;
  const [email, password] = which === "admin" ? [e.E2E_ADMIN_EMAIL, e.E2E_ADMIN_PASSWORD] : which === "student2" ? [e.E2E2_EMAIL, e.E2E2_PASSWORD] : [e.E2E_EMAIL, e.E2E_PASSWORD];
  if (!email || !password) throw new Error(`Missing credentials for test account "${which}" in .env.local`);
  return { email, password };
}

/** Signs a test account in and puts the real @supabase/ssr session cookies on the browser context. */
export async function signIn(context: BrowserContext, baseURL: string, which: TestAccount = "student") {
  const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: key } = process.env;
  const { email, password } = account(which);
  if (!url || !key) throw new Error("Set NEXT_PUBLIC_SUPABASE_* (see .env.example)");
  const jar: { name: string; value: string }[] = [];
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => jar,
      setAll: (c) => c.forEach(({ name, value }) => { const i = jar.findIndex((j) => j.name === name); if (i >= 0) jar[i] = { name, value }; else jar.push({ name, value }); }),
    },
  });
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  await context.addCookies(jar.filter((c) => c.value).map((c) => ({ ...c, url: baseURL })));
}

/** A supabase-js client signed in as the E2E account (RLS applies — it can only touch its own rows). */
export async function testUserClient(which: TestAccount = "student") {
  const { createClient } = await import("@supabase/supabase-js");
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  const { data, error } = await sb.auth.signInWithPassword(account(which));
  if (error) throw error;
  return { sb, userId: data.user.id };
}

/** Puts the E2E student in a known state. */
export async function setStudentState(state: { onboarded: boolean; departmentId?: string | null; level?: number | null; courseIds?: string[] }, which: TestAccount = "student") {
  const { sb, userId } = await testUserClient(which);
  const patch: Record<string, unknown> = { onboarded: state.onboarded };
  if (state.departmentId !== undefined) patch.department_id = state.departmentId;
  if (state.level !== undefined) patch.level = state.level;
  await sb.from("profiles").update(patch).eq("id", userId);
  if (state.courseIds) {
    await sb.from("student_courses").delete().eq("student_id", userId);
    if (state.courseIds.length) await sb.from("student_courses").insert(state.courseIds.map((course_id) => ({ student_id: userId, course_id })));
  }
  await sb.auth.signOut({ scope: "local" }); // local only — a global sign-out would end the browser's session too
}
