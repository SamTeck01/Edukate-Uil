import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { setStudentState, signIn, testUserClient } from "./auth";

test.use({ viewport: { width: 360, height: 800 } });

async function chem() {
  const { sb } = await testUserClient();
  const { data: c } = await sb.from("departments").select("id").eq("name", "Chemistry").single();
  const { data: p } = await sb.from("departments").select("id").eq("name", "Physics").single();
  const { data: course } = await sb.from("courses").select("id").eq("code", "CHM 101").single();
  return { chem: c!.id, phys: p!.id, chm101: course!.id };
}

test.describe("S19 profile", () => {
  test.beforeEach(async ({ context, baseURL }) => {
    const { chem: dept } = await chem();
    await setStudentState({ onboarded: true, departmentId: dept, level: 100, courseIds: [] });
    const { sb, userId } = await testUserClient();
    await sb.from("profiles").update({ full_name: "E2E Student", avatar_url: null }).eq("id", userId);
    await signIn(context, baseURL!);
  });
  test.afterAll(async () => {
    const { sb, userId } = await testUserClient();
    await sb.from("profiles").update({ full_name: "E2E Student", avatar_url: null }).eq("id", userId);
    const { data } = await sb.storage.from("avatars").list(userId);
    if (data?.length) await sb.storage.from("avatars").remove(data.map((f) => `${userId}/${f.name}`));
    await setStudentState({ onboarded: true, courseIds: [] });
  });

  test("shows the signed-in student's real details", async ({ page }) => {
    await page.goto("/profile");
    await expect(page.getByText("E2E Student")).toBeVisible();
    await expect(page.getByText(process.env.E2E_EMAIL!)).toBeVisible();
    await expect(page.getByText("100 level").first()).toBeVisible();
    await expect(page.getByText("No courses yet — add some")).toBeVisible();
  });

  test("edit name + academic info → saved, confirmed, and shown across the app", async ({ page }) => {
    await page.goto("/profile");
    await page.getByRole("link", { name: /Edit profile/ }).click();
    await page.getByLabel("Full name").fill("Renamed Student");
    await page.getByLabel("Department").selectOption({ label: "Physics" });
    await page.getByLabel("Level").selectOption("200");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByText("Profile updated")).toBeVisible();
    await expect(page.getByText("Renamed Student")).toBeVisible();
    await expect(page.getByText("Physics · 200")).toBeVisible();
    await page.goto("/dashboard");
    await expect(page.getByRole("link", { name: /Hello, Renamed/ })).toBeVisible();
    await expect(page.getByText("Physics · 200 level")).toBeVisible();
  });

  test("avatar upload validates type and saves a picture", async ({ page }) => {
    await page.goto("/profile/edit");
    await page.waitForLoadState("networkidle"); // hydrated, so the file input's handler is attached
    await page.locator("#avatar").setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hi") });
    await expect(page.getByText("Use a JPG, PNG or WebP image.")).toBeVisible();
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
    await page.locator("#avatar").setInputFiles({ name: "me.png", mimeType: "image/png", buffer: png });
    await expect(page.getByRole("button", { name: "Change photo" })).toBeVisible();
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Profile updated")).toBeVisible();
    await expect(page.locator('a[aria-label="Change profile picture"] img')).toHaveAttribute("src", /r2\.cloudflarestorage\.com\/.*\/avatars\//);
  });

  test("update courses from profile", async ({ page }) => {
    await page.goto("/profile");
    await page.getByRole("link", { name: /My courses/ }).click();
    await page.getByRole("group", { name: "Courses" }).getByText("CHM 101").click();
    await page.getByRole("button", { name: "Save 1 course" }).click();
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByText("Courses updated")).toBeVisible();
    await expect(page.getByRole("link", { name: /My courses/ })).toContainText("CHM 101");
  });

  test("change password requires the current one, then works", async ({ page }) => {
    const email = process.env.E2E_EMAIL!, original = process.env.E2E_PASSWORD!, fresh = "Changed-pass-77";
    try {
      await page.goto("/profile/password");
      await page.getByLabel("Current password").fill("wrong-password1");
      await page.getByLabel("New password", { exact: true }).fill(fresh);
      await page.getByLabel("Confirm new password").fill(fresh);
      await page.getByRole("button", { name: "Change password" }).click();
      await expect(page.getByText("Current password is incorrect")).toBeVisible();
      await expect(page.getByLabel("Confirm new password")).toHaveValue(fresh); // not wiped by the failed attempt
      await page.getByLabel("Current password").fill(original);
      await page.getByRole("button", { name: "Change password" }).click();
      await expect(page.getByText("Password changed")).toBeVisible();
      const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
      expect((await sb.auth.signInWithPassword({ email, password: fresh })).error).toBeNull();
    } finally {
      const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
      const { error } = await sb.auth.signInWithPassword({ email, password: fresh });
      if (!error) await sb.auth.updateUser({ password: original });
    }
  });

  test("students cannot change their own role", async () => {
    const { sb, userId } = await testUserClient();
    const { error } = await sb.from("profiles").update({ role: "admin" }).eq("id", userId);
    expect(error?.message).toMatch(/Not allowed to change role/);
    const { data } = await sb.from("profiles").select("role").eq("id", userId).single();
    expect(data?.role).toBe("student");
  });

  test("log out ends the session", async ({ page }) => {
    await page.goto("/profile");
    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/profile");
    await expect(page).toHaveURL(/\/login\?next=%2Fprofile/);
  });
});
