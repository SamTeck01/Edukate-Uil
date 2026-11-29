import { expect, test, type Page } from "@playwright/test";
import { setStudentState, signIn, testUserClient } from "./auth";

test.use({ viewport: { width: 360, height: 800 } });
const go = async (page: Page, url: string) => { await page.goto(url); await page.waitForLoadState("networkidle"); };
async function ids() {
  const { sb, userId } = await testUserClient();
  const { data } = await sb.from("materials").select("id, title").like("title", "[E2E]%");
  return { sb, userId, viewer: data?.find((d) => d.title === "[E2E] Viewer test PDF")?.id, broken: data?.find((d) => d.title === "[E2E] Broken file")?.id };
}

test.describe("S09 material viewer", () => {
  let viewer: string | undefined, broken: string | undefined;
  test.beforeEach(async ({ context, baseURL }) => {
    ({ viewer, broken } = await ids());
    test.skip(!viewer || !broken, "viewer fixtures not loaded");
    const { sb, userId } = await testUserClient();
    await sb.from("material_progress").delete().eq("student_id", userId);
    await sb.from("material_votes").delete().eq("student_id", userId);
    await setStudentState({ onboarded: true });
    await signIn(context, baseURL!);
  });
  test.afterAll(async () => {
    const { sb, userId } = await testUserClient();
    await sb.from("material_progress").delete().eq("student_id", userId);
    await sb.from("material_votes").delete().eq("student_id", userId);
  });

  test("shows the material's details", async ({ page }) => {
    await go(page, `/materials/${viewer}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("[E2E] Viewer test PDF");
    const about = page.getByRole("region", { name: "About this material" });
    for (const t of ["CHM 101", "Chemistry", "100 level · first semester", "Lecture note", "2025/2026", "Added", "You", "Verified by a moderator", "Three short pages"]) await expect(about).toContainText(t);
  });

  test("PDF renders; page navigation, page input and zoom work; progress is saved", async ({ page }) => {
    await go(page, `/materials/${viewer}`);
    const doc = page.getByRole("region", { name: /Document, page 1 of 3/ });
    await expect(doc).toBeVisible();
    await expect(page.locator(".react-pdf__Page canvas")).toBeVisible({ timeout: 15000 });
    await expect(page.locator(".react-pdf__Page")).toHaveAttribute("data-page-number", "1");
    await page.getByRole("button", { name: "Next page" }).click();
    await expect(page.locator(".react-pdf__Page")).toHaveAttribute("data-page-number", "2");
    await page.getByLabel("Page number").fill("3");
    await expect(page.locator(".react-pdf__Page")).toHaveAttribute("data-page-number", "3");
    await expect(page.getByRole("button", { name: "Next page" })).toBeDisabled();
    const w1 = (await page.locator(".react-pdf__Page canvas").boundingBox())!.width;
    await page.getByRole("button", { name: "Zoom in" }).click();
    await expect(page.getByText("125%")).toBeVisible();
    await expect.poll(async () => (await page.locator(".react-pdf__Page canvas").boundingBox())!.width).toBeGreaterThan(w1);
    await page.waitForTimeout(1500); // debounced save
    const { sb, userId } = await testUserClient();
    const { data } = await sb.from("material_progress").select("last_page, status").eq("student_id", userId).eq("material_id", viewer!).single();
    expect(data).toMatchObject({ last_page: 3, status: "in_progress" });
    await go(page, `/materials/${viewer}`); // resumes where you left off
    await expect(page.locator(".react-pdf__Page")).toHaveAttribute("data-page-number", "3", { timeout: 15000 });
  });

  test("download works where allowed; refused where not", async ({ page, request }) => {
    await go(page, `/materials/${viewer}`);
    const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download" }).click()]);
    expect(dl.suggestedFilename()).toBe("viewer.pdf");
    const res = await page.request.get(`/api/materials/${broken}/file?download=1`, { maxRedirects: 0 });
    expect(res.status()).toBe(403);
    expect((await request.get(`/api/materials/${viewer}/file`, { maxRedirects: 0 })).status()).toBe(401); // no session → no file
  });

  test("mark as completed, toggle back", async ({ page }) => {
    await go(page, `/materials/${viewer}`);
    await page.getByRole("button", { name: "Mark as completed" }).click();
    await expect(page.getByText("Marked as completed")).toBeVisible();
    const { sb, userId } = await testUserClient();
    await expect.poll(async () => (await sb.from("material_progress").select("status").eq("student_id", userId).eq("material_id", viewer!).single()).data?.status).toBe("completed");
    await page.getByRole("button", { name: "Completed" }).click();
    await expect(page.getByText("Marked as in progress")).toBeVisible();
  });

  test("usefulness can't be inflated by the same account", async ({ page }) => {
    await go(page, `/materials/${viewer}`);
    await page.getByRole("button", { name: /Mark as useful \(0\)/ }).click();
    await expect(page.getByRole("button", { name: /Mark as useful \(1\)/ })).toBeVisible();
    const { sb, userId } = await testUserClient();
    await expect.poll(async () => (await sb.from("material_votes").select("material_id").eq("student_id", userId).eq("material_id", viewer!)).data?.length).toBe(1);
    const again = await sb.from("material_votes").insert({ material_id: viewer!, student_id: userId });
    expect(again.error?.code).toBe("23505"); // duplicate key — one vote per student
    await go(page, `/materials/${viewer}`);
    await expect(page.getByRole("button", { name: /Mark as useful \(1\)/ })).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: /Mark as useful \(1\)/ }).click();
    await expect(page.getByRole("button", { name: /Mark as useful \(0\)/ })).toBeVisible();
  });

  test("report can be submitted", async ({ page }) => {
    await go(page, `/materials/${viewer}`);
    await page.getByRole("button", { name: "Report material" }).click();
    const dlg = page.getByRole("dialog", { name: "Report material" });
    await dlg.getByRole("button", { name: "Send report" }).click();
    await expect(dlg.getByText("Choose a reason")).toBeVisible();
    await dlg.getByText("Poor quality or unreadable").click();
    await dlg.getByLabel("Details (optional)").fill("[E2E] automated test report");
    await dlg.getByRole("button", { name: "Send report" }).click();
    await expect(page.getByText(/Report sent/)).toBeVisible();
    const { sb } = await testUserClient();
    const { data } = await sb.from("material_reports").select("reason").eq("material_id", viewer!).eq("details", "[E2E] automated test report");
    expect(data?.[0]?.reason).toBe("Poor quality or unreadable");
  });

  test("broken file shows an error with alternatives", async ({ page }) => {
    await go(page, `/materials/${broken}`);
    await expect(page.getByRole("heading", { name: "This file didn’t load" })).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to course" })).toBeVisible();
  });

  test("unknown material shows not available", async ({ page }) => {
    await go(page, `/materials/00000000-0000-0000-0000-000000000000`);
    await expect(page.getByRole("heading", { name: "Material not available" })).toBeVisible();
  });
});
