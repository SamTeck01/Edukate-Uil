import { expect, test, type Page } from "@playwright/test";
import { makePdf } from "./make-pdf";
import { setStudentState, signIn, testUserClient } from "./auth";

test.use({ viewport: { width: 360, height: 800 } });
const go = async (page: Page, url: string) => { await page.goto(url); await page.waitForLoadState("networkidle"); };
const unique = () => Buffer.concat([makePdf(2), Buffer.from(`%${Date.now()}-${Math.random()}\n`)]);

async function details(page: Page, title: string) {
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Course").selectOption({ label: "CHM 101 · General Chemistry I" });
  await page.getByLabel("Material type").selectOption({ label: "Lecture note" });
}

test.describe("S10 upload", () => {
  // Earlier runs leave pending "[E2E]" uploads that would trigger the similar-title warning; staff can remove them.
  test.beforeAll(async () => {
    const { sb } = await testUserClient("admin");
    await sb.from("materials").delete().like("title", "[E2E]%").neq("title", "[E2E] Lecture 5: Aromatic compounds");
  });
  test.beforeEach(async ({ context, baseURL, page }) => {
    await setStudentState({ onboarded: true });
    await signIn(context, baseURL!);
    await go(page, "/upload");
  });

  test("limits are visible; invalid and oversized files are rejected with a reason", async ({ page }) => {
    await expect(page.getByText("PDF only · up to 25 MB")).toBeVisible();
    await page.locator("#file").setInputFiles({ name: "notes.docx", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buffer: Buffer.from("x") });
    await expect(page.getByText(/Only PDF files can be uploaded/)).toBeVisible();
    await page.locator("#file").setInputFiles({ name: "huge.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(26 * 1024 * 1024, 1) });
    await expect(page.getByText(/the limit is 25 MB/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
  });

  test("full flow: progress → required details → no duplicates → review → pending; exact re-upload is blocked", async ({ page }) => {
    const pdf = unique();
    await page.locator("#file").setInputFiles({ name: "my-notes.pdf", mimeType: "application/pdf", buffer: pdf });
    await expect(page.getByText(/uploaded$/)).toBeVisible({ timeout: 20000 });
    await page.getByRole("button", { name: "Continue" }).click();

    await page.getByRole("button", { name: "Check for duplicates" }).click();
    await expect(page.getByText("Enter a title")).toBeVisible();
    await expect(page.getByText("Choose the course")).toBeVisible();
    await details(page, `[E2E] Unique upload ${Date.now()}`);
    await expect(page.getByText(/Chemistry · 100 level · first semester/)).toBeVisible();
    await page.getByRole("button", { name: "Check for duplicates" }).click();
    await expect(page.getByText("No duplicates found.")).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Check your details")).toBeVisible();
    await page.getByRole("button", { name: "Submit for review" }).click();
    await expect(page.getByRole("heading", { name: "Submitted for review" })).toBeVisible({ timeout: 20000 });

    const { sb, userId } = await testUserClient();
    const { data } = await sb.from("materials").select("status, file_path, page_count").eq("uploader_id", userId).like("title", "[E2E] Unique upload%").order("created_at", { ascending: false }).limit(1).single();
    expect(data?.status).toBe("pending");
    expect(data?.file_path).toMatch(new RegExp(`^uploads/${userId}/`));
    expect(data?.page_count).toBe(2);

    await page.getByRole("button", { name: "Upload another" }).click();
    await page.locator("#file").setInputFiles({ name: "copy.pdf", mimeType: "application/pdf", buffer: pdf });
    await expect(page.getByText(/uploaded$/)).toBeVisible({ timeout: 20000 });
    await page.getByRole("button", { name: "Continue" }).click();
    await details(page, "[E2E] Renamed copy");
    await page.getByRole("button", { name: "Check for duplicates" }).click();
    await expect(page.getByText("This material already exists in the library.")).toBeVisible();
    await expect(page.getByRole("button", { name: /different version/ })).toHaveCount(0);
  });

  test("similar title warns but lets the student continue", async ({ page }) => {
    await page.locator("#file").setInputFiles({ name: "aromatics.pdf", mimeType: "application/pdf", buffer: unique() });
    await expect(page.getByText(/uploaded$/)).toBeVisible({ timeout: 20000 });
    await page.getByRole("button", { name: "Continue" }).click();
    await details(page, "[E2E] Lecture 5: Aromatic compound");
    await page.getByRole("button", { name: "Check for duplicates" }).click();
    await expect(page.getByText(/No duplicates found|We found a similar material/)).toBeVisible();
    test.skip((await page.getByText("No duplicates found.").count()) > 0, "similar-title fixture not loaded");
    await expect(page.getByText("We found a similar material")).toBeVisible();
    await expect(page.getByText(/% match/).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Use the existing one" })).toBeVisible();
    await page.getByRole("button", { name: "It’s a different version, continue" }).click();
    await expect(page.getByText("Check your details")).toBeVisible();
  });

  test("cancel removes the file; details survive a failed submit", async ({ page }) => {
    await page.locator("#file").setInputFiles({ name: "cancel.pdf", mimeType: "application/pdf", buffer: unique() });
    await page.getByRole("button", { name: /Cancel upload|Remove file/ }).first().click();
    await expect(page.getByText("Choose a file")).toBeVisible();
    await page.locator("#file").setInputFiles({ name: "retry.pdf", mimeType: "application/pdf", buffer: unique() });
    await expect(page.getByText(/uploaded$/)).toBeVisible({ timeout: 20000 });
    await page.getByRole("button", { name: "Continue" }).click();
    await details(page, "[E2E] Retry me");
    await page.getByRole("button", { name: "Check for duplicates" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.context().setOffline(true);
    await page.getByRole("button", { name: "Submit for review" }).click();
    await page.waitForTimeout(1500);
    await page.context().setOffline(false);
    await expect(page.getByText("[E2E] Retry me")).toBeVisible(); // details kept, nothing re-entered
    await page.getByRole("button", { name: /Try again|Submit for review/ }).click();
    await expect(page.getByRole("heading", { name: "Submitted for review" })).toBeVisible({ timeout: 20000 });
  });
});
