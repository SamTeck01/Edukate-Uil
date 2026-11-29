import { expect, test, type Page } from "@playwright/test";
import { setStudentState, signIn, testUserClient } from "./auth";

test.use({ viewport: { width: 360, height: 800 } });
const go = async (page: Page, url: string) => { await page.goto(url); await page.waitForLoadState("networkidle"); };

test.describe("S11 my uploads", () => {
  test.beforeEach(async ({ context, baseURL, page }) => {
    await setStudentState({ onboarded: true });
    await signIn(context, baseURL!);
    await go(page, "/my-uploads");
    test.skip((await page.getByText("[E2E] Waiting notes").count()) === 0, "my-uploads fixtures not loaded");
  });

  test("only own uploads, each status shown accurately", async ({ page }) => {
    await expect(page.getByText("Only you can see uploads until they’re approved.")).toBeVisible();
    await expect(page.getByText("[E2E] Someone else pending")).toHaveCount(0);
    const card = (t: string) => page.locator("li", { hasText: t });
    await expect(card("[E2E] Needs fix notes")).toContainText("Needs correction");
    await expect(card("[E2E] Needs fix notes")).toContainText("Wrong course selected.");
    await expect(card("[E2E] Waiting notes")).toContainText("Pending review");
    await expect(card("[E2E] Waiting notes")).toContainText("not visible in the library yet");
    await expect(card("[E2E] Blurry slides")).toContainText("Reason: Pages are too blurry to read.");
    await expect(card("[E2E] Live notes")).toContainText("Approved");
    await expect(card("[E2E] Live notes")).toContainText("7 found useful");
  });

  test("approved links to the published material; pending is not in the library", async ({ page }) => {
    await page.getByRole("link", { name: /\[E2E\] Live notes/ }).click();
    await expect(page).toHaveURL(/\/materials\//);
    await go(page, "/library?q=Waiting%20notes");
    await expect(page.getByText("[E2E] Waiting notes")).toHaveCount(0);
  });

  test("status tabs filter", async ({ page }) => {
    await page.getByRole("tab", { name: /^Rejected/ }).click();
    await expect(page.getByText("[E2E] Blurry slides")).toBeVisible();
    await expect(page.getByText("[E2E] Live notes")).toHaveCount(0);
  });

  test("correct and resubmit → pending again", async ({ page }) => {
    await page.getByRole("link", { name: "Edit and resubmit" }).click();
    await expect(page.getByText("Reviewer: Wrong course selected.")).toBeVisible();
    await page.getByLabel("Title").fill("[E2E] Needs fix notes (fixed)");
    await page.getByLabel("Course").selectOption({ label: "PHY 101 · General Physics I" });
    await page.getByRole("button", { name: "Resubmit for review" }).click();
    await expect(page).toHaveURL(/\/my-uploads/);
    await expect(page.getByText("Resubmitted for review")).toBeVisible();
    await expect(page.locator("li", { hasText: "(fixed)" })).toContainText("Pending review");
    const { sb } = await testUserClient();
    const { data } = await sb.from("materials").select("status, courses(code)").eq("title", "[E2E] Needs fix notes (fixed)").single();
    expect(data?.status).toBe("pending");
    const c = data?.courses as unknown as { code: string } | { code: string }[] | null;
    expect(Array.isArray(c) ? c[0]?.code : c?.code).toBe("PHY 101");
  });

  test("rejected/approved uploads can't be edited, even directly", async ({ page }) => {
    const { sb } = await testUserClient();
    const { data } = await sb.from("materials").select("id").eq("title", "[E2E] Blurry slides").single();
    await go(page, `/my-uploads/${data!.id}/edit`);
    await expect(page.getByText(/has been rejected and can’t be edited/)).toBeVisible();
    const upd = await sb.from("materials").update({ status: "pending" }).eq("id", data!.id).select("id");
    expect(upd.data ?? []).toHaveLength(0); // RLS blocks it
  });
});
