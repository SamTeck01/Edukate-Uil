import { expect, test, type Page } from "@playwright/test";
import { setStudentState, signIn, testUserClient } from "./auth";

test.use({ viewport: { width: 360, height: 800 } });
const go = async (page: Page, url: string) => { await page.goto(url); await page.waitForLoadState("networkidle"); };

async function reset() {
  const { sb, userId } = await testUserClient("student2");
  await sb.from("user_settings").upsert({ user_id: userId, notify_upload_updates: true, notify_new_materials: true, notify_exam: true, notify_flashcards: false, notify_daily: false }, { onConflict: "user_id" });
  await sb.from("deletion_requests").delete().eq("user_id", userId);
  return { sb, userId };
}

test.describe("S23 settings", () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await reset();
    await setStudentState({ onboarded: true }, "student2");
    await signIn(context, baseURL!, "student2");
  });
  test.afterAll(async () => { await reset(); });

  test("shows account info, links and privacy information; no overflow", async ({ page }) => {
    await go(page, "/settings");
    await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Account information" })).toContainText("@");
    await expect(page.getByRole("region", { name: "Privacy information" })).toContainText("private to your account");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole("link", { name: /Change password/ }).click();
    await expect(page).toHaveURL(/\/profile\/password/);
    await go(page, "/settings");
    await page.getByRole("link", { name: /Send feedback/ }).click();
    await expect(page).toHaveURL(/\/feedback/);
    await go(page, "/settings");
    await page.getByRole("link", { name: "Read the full privacy policy" }).click();
    await expect(page).toHaveURL(/\/privacy/);
  });

  test("notification preferences are saved and persist after reload", async ({ page }) => {
    await go(page, "/settings");
    const daily = page.getByRole("switch", { name: "Daily study reminder" });
    const newMat = page.getByRole("switch", { name: "New materials" });
    await expect(daily).toHaveAttribute("aria-checked", "false");
    await expect(newMat).toHaveAttribute("aria-checked", "true");
    await daily.click();
    await expect(page.getByText("Preference saved")).toBeVisible();
    await newMat.click();
    await expect(newMat).toHaveAttribute("aria-checked", "false");
    await expect.poll(async () => (await (await testUserClient("student2")).sb.from("user_settings").select("notify_daily, notify_new_materials").maybeSingle()).data).toMatchObject({ notify_daily: true, notify_new_materials: false });
    await page.reload(); await page.waitForLoadState("networkidle");
    await expect(page.getByRole("switch", { name: "Daily study reminder" })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByRole("switch", { name: "New materials" })).toHaveAttribute("aria-checked", "false");
  });

  test("log out asks for confirmation", async ({ page }) => {
    await go(page, "/settings");
    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page.getByRole("alertdialog")).toContainText("Log out?");
    await page.getByRole("button", { name: "Stay logged in" }).click();
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await page.getByRole("button", { name: "Log out" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("account deletion needs typed confirmation, is only a request, and can be cancelled", async ({ page }) => {
    await go(page, "/settings");
    await page.getByRole("button", { name: "Request account deletion" }).click();
    await page.getByRole("button", { name: "Request deletion" }).click();
    await expect(page.getByText("Type DELETE to confirm").last()).toBeVisible();
    await page.getByLabel("Type DELETE to confirm").fill("DELETE");
    await page.getByRole("button", { name: "Request deletion" }).click();
    await expect(page.getByText(/Deletion requested/)).toBeVisible();
    const { sb, userId } = await testUserClient("student2");
    expect((await sb.from("deletion_requests").select("status").eq("user_id", userId)).data).toEqual([{ status: "pending" }]);
    await page.reload(); await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Cancel deletion request" }).click();
    await expect(page.getByRole("button", { name: "Request account deletion" })).toBeVisible();
    expect((await sb.from("deletion_requests").select("status").eq("user_id", userId)).data).toEqual([]);
    // the account still exists
    expect((await sb.from("profiles").select("id").eq("id", userId)).data).toHaveLength(1);
  });

  test("RLS: student2 cannot read or write other users' settings or deletion requests", async () => {
    const { sb, userId } = await testUserClient("student2");
    const other = crypto.randomUUID();
    expect((await sb.from("user_settings").insert({ user_id: other })).error).not.toBeNull();
    expect((await sb.from("deletion_requests").insert({ user_id: other })).error).not.toBeNull();
    await sb.from("user_settings").upsert({ user_id: userId, notify_daily: true }, { onConflict: "user_id" });
    expect(((await sb.from("user_settings").select("user_id")).data ?? []).every((r) => r.user_id === userId)).toBe(true);
    expect(((await sb.from("deletion_requests").select("user_id")).data ?? []).every((r) => r.user_id === userId)).toBe(true);
  });
});
