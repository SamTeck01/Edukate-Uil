import { createServerClient } from "@supabase/ssr";
import type { BrowserContext } from "@playwright/test";

/** Signs the E2E test account in and puts the real @supabase/ssr session cookies on the browser context. */
export async function signIn(context: BrowserContext, baseURL: string) {
  const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: key, E2E_EMAIL: email, E2E_PASSWORD: password } = process.env;
  if (!url || !key || !email || !password) throw new Error("Set NEXT_PUBLIC_SUPABASE_* and E2E_EMAIL/E2E_PASSWORD (see .env.example)");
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
