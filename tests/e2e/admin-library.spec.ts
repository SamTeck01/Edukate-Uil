import { AwsClient } from "aws4fetch";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { makePdf } from "./make-pdf";
import { signIn, testUserClient } from "./auth";

test.use({ viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false });
test.describe.configure({ mode: "serial" });

const P = "[E2E-L]";
const go = async (page: Page, url: string) => { await page.goto(url); await page.waitForLoadState("networkidle"); };
const unique = () => Buffer.concat([makePdf(2), Buffer.from(`%${Date.now()}-${Math.random()}\n`)]);
const r2 = () => {
  const { R2_ACCOUNT_ID: a, R2_ACCESS_KEY_ID: k, R2_SECRET_ACCESS_KEY: s, R2_BUCKET: b } = process.env;
  return { aws: new AwsClient({ accessKeyId: k!, secretAccessKey: s!, service: "s3", region: "auto" }), base: `https://${a}.r2.cloudflarestorage.com/${b}/` };
};
const KEY = "e2e-l/fixture.pdf";
let id = "";
const title = `${P} Seed ${Date.now()}`;

async function student(browser: Browser, baseURL: string) {
  const ctx = await browser.newContext({ baseURL });
  await signIn(ctx, baseURL, "student2");
  return { ctx, page: await ctx.newPage() };
}

async function cleanup() {
  const { sb } = await testUserClient("admin");
  const { data } = await sb.from("materials").select("id, file_path").like("title", `${P}%`);
  const { aws, base } = r2();
  for (const m of data ?? []) await aws.fetch(base + m.file_path, { method: "DELETE" }).catch(() => undefined);
  await aws.fetch(base + KEY, { method: "DELETE" }).catch(() => undefined);
  await sb.from("materials").delete().like("title", `${P}%`);
}

test.beforeAll(async () => {
  await cleanup();
  const { sb, userId } = await testUserClient("admin");
  const { aws, base } = r2();
  const pdf = unique();
  const put = await aws.fetch(base + KEY, { method: "PUT", body: new Uint8Array(pdf), headers: { "content-type": "application/pdf" } });
  if (!put.ok) throw new Error(`R2 PUT ${put.status}`);
  const { data: course } = await sb.from("courses").select("id").eq("code", "CHM 101").single();
  const { createHash } = await import("node:crypto");
  const { data, error } = await sb.from("materials").insert({
    title, course_id: course!.id, material_type: "lecture_note", file_path: KEY, file_name: "seed.pdf", file_size: pdf.length,
    mime_type: "application/pdf", file_hash: createHash("sha256").update(pdf).digest("hex"), page_count: 2, uploader_id: userId, status: "approved",
  }).select("id").single();
  if (error) throw error;
  id = data.id;
});
test.afterAll(cleanup);

test("student gets the 403 screen", async ({ context, baseURL, page }) => {
  await signIn(context, baseURL!, "student2");
  await go(page, "/admin/library");
  await expect(page.getByRole("heading", { name: /don’t have access|Access denied/ })).toBeVisible();
  await expect(page.getByTestId("lib-row")).toHaveCount(0);
});

test.describe("as admin", () => {
  test.beforeEach(async ({ context, baseURL }) => { await signIn(context, baseURL!, "admin"); });
  const row = (page: Page, t: string) => page.locator(`[data-testid="lib-row"][data-title="${t}"]`);

  test("search finds the material; edit metadata reflects in the student view", async ({ page, browser, baseURL }) => {
    await go(page, `/admin/library?q=${encodeURIComponent(P)}`);
    await expect(row(page, title)).toBeVisible();
    const edited = `${P} Edited ${Date.now()}`;
    await row(page, title).getByRole("button", { name: "Edit" }).click();
    await row(page, title).getByLabel("Title").fill("x");
    await row(page, title).getByRole("button", { name: "Save changes" }).click();
    await expect(row(page, title).getByText(/at least 3 characters/)).toBeVisible();
    await row(page, title).getByLabel("Title").fill(edited);
    await row(page, title).getByLabel("Description").fill("Edited by E2E");
    await row(page, title).getByRole("button", { name: "Save changes" }).click();
    await expect(row(page, edited)).toBeVisible({ timeout: 15000 });

    const s = await student(browser, baseURL!);
    await go(s.page, `/materials/${id}`);
    await expect(s.page.getByRole("heading", { name: edited })).toBeVisible();
    await s.ctx.close();
    const { sb, userId } = await testUserClient("admin");
    const { data } = await sb.from("audit_log").select("id").eq("entity_id", id).eq("action", "material.edited").eq("actor_id", userId);
    expect(data?.length).toBeGreaterThan(0);
  });

  test("toggle Verified and Download allowed", async ({ page }) => {
    await go(page, `/admin/library?q=${encodeURIComponent(P)}`);
    const r = page.getByTestId("lib-row").first();
    await r.getByRole("switch", { name: /^Verified/ }).click();
    await r.getByRole("switch", { name: /^Download allowed/ }).click();
    const { sb } = await testUserClient("admin");
    await expect.poll(async () => (await sb.from("materials").select("is_verified, download_allowed").eq("id", id).single()).data, { timeout: 15000 })
      .toEqual({ is_verified: true, download_allowed: false });
  });

  test("replace file keeps the row, swaps the object and deletes the old one", async ({ page }) => {
    await go(page, `/admin/library?q=${encodeURIComponent(P)}`);
    const r = page.getByTestId("lib-row").first();
    const { sb } = await testUserClient("admin");
    const before = (await sb.from("materials").select("file_hash").eq("id", id).single()).data!;
    await r.locator('input[type="file"]').setInputFiles({ name: "v2.pdf", mimeType: "application/pdf", buffer: unique() });
    await expect(page.getByText("File replaced")).toBeVisible({ timeout: 25000 });
    const after = (await sb.from("materials").select("file_hash, file_path, file_name").eq("id", id).single()).data!;
    expect(after.file_hash).not.toBe(before.file_hash);
    expect(after.file_name).toBe("v2.pdf");
    const { aws, base } = r2();
    expect((await aws.fetch(base + KEY, { method: "HEAD" })).status).toBe(404);
    // not a PDF is refused server-side
    await r.locator('input[type="file"]').setInputFiles({ name: "bad.pdf", mimeType: "application/pdf", buffer: Buffer.from("not a pdf at all") });
    await expect(page.getByText(/isn’t a valid PDF/).first()).toBeVisible({ timeout: 25000 });
  });

  test("soft delete hides it from students and keeps an audit entry", async ({ page, browser, baseURL }) => {
    await go(page, `/admin/library?q=${encodeURIComponent(P)}`);
    const r = page.getByTestId("lib-row").first();
    await r.getByRole("button", { name: "Delete" }).click();
    await r.getByRole("button", { name: "Yes, delete" }).click();
    await expect(page.getByTestId("lib-row")).toHaveCount(0, { timeout: 15000 });

    const { sb } = await testUserClient("admin");
    const { data: m } = await sb.from("materials").select("deleted_at").eq("id", id).single();
    expect(m?.deleted_at).toBeTruthy();
    const { data: a } = await sb.from("audit_log").select("id").eq("entity_id", id).eq("action", "material.deleted");
    expect(a?.length).toBe(1);

    await go(page, `/admin/library?q=${encodeURIComponent(P)}&status=deleted`);
    await expect(page.getByTestId("lib-row").first().getByText("Deleted", { exact: true })).toBeVisible();

    const s = await student(browser, baseURL!);
    await go(s.page, `/library?q=${encodeURIComponent(P)}`);
    await expect(s.page.getByText("Edited ", { exact: false })).toHaveCount(0);
    await expect(s.page.locator(`a[href="/materials/${id}"]`)).toHaveCount(0);
    await go(s.page, `/materials/${id}`);
    await expect(s.page.getByRole("heading", { name: "Material not available" })).toBeVisible();
    await s.ctx.close();
  });

  test("staff upload goes straight to approved and is visible to students", async ({ page, browser, baseURL }) => {
    await go(page, "/admin/library/upload");
    await page.locator("#file").setInputFiles({ name: "staff.pdf", mimeType: "application/pdf", buffer: unique() });
    await expect(page.getByText(/uploaded$/)).toBeVisible({ timeout: 20000 });
    await page.getByRole("button", { name: "Continue" }).click();
    const t = `${P} Staff upload ${Date.now()}`;
    await page.getByLabel("Title").fill(t);
    await page.getByLabel("Course").selectOption({ label: "CHM 101 · General Chemistry I" });
    await page.getByLabel("Material type").selectOption({ label: "Lecture note" });
    await page.getByRole("button", { name: "Check for duplicates" }).click();
    await expect(page.getByText("No duplicates found.")).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: /Submit|Publish/ }).click();
    await expect(page.getByRole("heading", { name: "Published" })).toBeVisible({ timeout: 20000 });

    const { sb } = await testUserClient("admin");
    const { data } = await sb.from("materials").select("id, status").eq("title", t).single();
    expect(data?.status).toBe("approved");
    const s = await student(browser, baseURL!);
    await go(s.page, `/materials/${data!.id}`);
    await expect(s.page.getByRole("heading", { name: t })).toBeVisible();
    await s.ctx.close();
  });
});
