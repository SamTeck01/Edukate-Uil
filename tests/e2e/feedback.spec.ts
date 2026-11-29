import { expect, test, type Page } from "@playwright/test";
import { setStudentState, signIn, testUserClient } from "./auth";

test.use({ viewport: { width: 360, height: 800 } });
const go = async (page: Page, url: string) => { await page.goto(url); await page.waitForLoadState("networkidle"); };
// Students cannot delete feedback (by design); rows tagged "[E2E]" are removed with SQL after the run.
const MSG = `[E2E] The page footer links do not work ${Date.now()}`;

test.describe("S22 feedback", () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await setStudentState({ onboarded: true }, "student2");
    await signIn(context, baseURL!, "student2");
  });

  test("validates, submits, confirms and stores the report; no horizontal overflow", async ({ page }) => {
    await go(page, "/feedback");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole("button", { name: "Send feedback" }).click();
    await expect(page.getByText("Choose what this is about")).toBeVisible();
    await expect(page.getByText(/at least 5 characters/)).toBeVisible();
    for (const c of ["Website issue", "Incorrect material", "Broken document", "Buhari gave a wrong answer", "Feature suggestion", "Something else"]) await expect(page.getByText(c, { exact: true })).toBeVisible();
    await page.getByText("Website issue", { exact: true }).click();
    await page.getByLabel("Details").fill(MSG);
    await page.getByRole("button", { name: "Send feedback" }).click();
    await expect(page.getByRole("heading", { name: "Thank you — we got it" })).toBeVisible();
    const { sb, userId } = await testUserClient("student2");
    const { data } = await sb.from("feedback").select("category, message, status, user_id").eq("message", MSG);
    expect(data).toHaveLength(1);
    expect(data![0]).toMatchObject({ category: "website_issue", status: "new", user_id: userId });
  });

  test("report from a material page prefills the material and stores it", async ({ page }) => {
    const { sb } = await testUserClient("student2");
    const { data: m } = await sb.from("materials").select("id, title").eq("status", "approved").limit(1).maybeSingle();
    test.skip(!m, "no approved material");
    await go(page, `/feedback?material=${m!.id}`);
    await expect(page.getByRole("heading", { name: "Report a problem" })).toBeVisible();
    await expect(page.getByText(m!.title)).toBeVisible();
    await page.getByText("Broken document", { exact: true }).click();
    await page.getByLabel("Details").fill(MSG + " 2");
    await page.getByRole("button", { name: "Send feedback" }).click();
    await expect(page.getByRole("heading", { name: "Thank you — we got it" })).toBeVisible();
    const { data } = await sb.from("feedback").select("material_id").eq("message", MSG + " 2");
    expect(data?.[0]?.material_id).toBe(m!.id);
  });

  test("RLS: a student cannot read, edit or forge another user's feedback", async () => {
    const { sb, userId } = await testUserClient("student2");
    const { data: all } = await sb.from("feedback").select("user_id");
    expect((all ?? []).every((r) => r.user_id === userId)).toBe(true);
    const { data: other } = await sb.from("profiles").select("id").neq("id", userId).limit(1);
    // student2 can only see their own profile, so forge with a random uuid
    const forged = await sb.from("feedback").insert({ user_id: other?.[0]?.id ?? crypto.randomUUID(), category: "other", message: "forged feedback" });
    expect(forged.error).not.toBeNull();
    const upd = await sb.from("feedback").update({ status: "resolved" }).eq("user_id", userId).select();
    expect(upd.data ?? []).toHaveLength(0);
  });
});
