import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { setStudentState, signIn } from "./auth";

test.use({ viewport: { width: 360, height: 800 } });
test.beforeEach(async () => { await setStudentState({ onboarded: true }); });

test.describe("S04 password recovery", () => {
  test("request shows the same confirmation whether or not the account exists", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "Forgot password?" }).click();
    await expect(page.getByRole("heading", { name: /Reset your/ })).toBeVisible();
    await page.getByLabel("Email address").fill("no-such-student-xyz@gmail.com");
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
    await expect(page.getByText(/If an account exists for/)).toBeVisible();
    await expect(page.getByText(/Resend in 0:/)).toBeVisible();
  });

  test("invalid email is caught", async ({ page }) => {
    await page.goto("/forgot-password");
    await page.getByLabel("Email address").fill("nope@gmail");
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(page.getByText(/full email address/)).toBeVisible();
  });

  test("an expired/used link cannot set a password", async ({ page }) => {
    await page.goto("/auth/callback?code=not-a-real-code&next=/reset-password");
    await expect(page).toHaveURL(/\/forgot-password\?error=expired/);
    await expect(page.getByText(/expired or was already used/)).toBeVisible();
    await page.goto("/reset-password"); // no recovery session
    await expect(page.getByRole("link", { name: "Request a new link" })).toBeVisible();
    await expect(page.getByLabel("New password", { exact: true })).toHaveCount(0);
  });

  test("set a new password, confirm, then log in with it", async ({ page, context, baseURL }) => {
    const email = process.env.E2E_EMAIL!, original = process.env.E2E_PASSWORD!, fresh = "Fresh-pass-42";
    await signIn(context, baseURL!); // stands in for the session /auth/callback creates from the email link
    try {
      await page.goto("/reset-password");
      await page.getByLabel("New password", { exact: true }).fill(fresh);
      await page.getByLabel("Confirm new password").fill(fresh);
      await page.getByRole("button", { name: "Set new password" }).click();
      await expect(page).toHaveURL(/\/login\?reset=1/);
      await expect(page.getByText("Password updated. Log in with your new password.")).toBeVisible();
      await page.getByLabel("Email address").fill(email);
      await page.getByLabel("Password", { exact: true }).fill(fresh);
      await page.getByRole("button", { name: "Log in" }).click();
      await expect(page).toHaveURL(/\/dashboard$/);
    } finally {
      // Restore the test account's password.
      const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
      const { error } = await sb.auth.signInWithPassword({ email, password: fresh });
      if (!error) await sb.auth.updateUser({ password: original });
    }
  });
});
