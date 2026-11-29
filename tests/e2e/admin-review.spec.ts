import { expect, test, type Page } from "@playwright/test";
import { signIn, testUserClient } from "./auth";
import { deleteFixturePdf, putFixturePdf } from "./admin-fixture";

// Fixtures: three pending materials titled "[E2E-ADMIN] …" uploaded by student2 (created via SQL; see PROGRESS notes).
test.use({ viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false });
test.describe.configure({ mode: "serial" });

const go = async (page: Page, url: string) => { await page.goto(url); await page.waitForLoadState("networkidle"); };
const pick = (page: Page, title: string) => page.getByRole("list", { name: "Uploads waiting" }).getByRole("button", { name: new RegExp(title) });

test.beforeAll(async () => { await putFixturePdf(); });
test.afterAll(async () => { await deleteFixturePdf(); });

test("student gets the 403 screen, no admin data", async ({ context, baseURL, page }) => {
  await signIn(context, baseURL!, "student2");
  await go(page, "/admin/review");
  await expect(page.getByRole("heading", { name: /don’t have access|Access denied/ })).toBeVisible();
  await expect(page.getByText("[E2E-ADMIN]")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Go home|Back to dashboard/ })).toHaveAttribute("href", "/dashboard");
});

test("signed-out visitors are sent to log in", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login\?next=%2Fadmin/);
});

test.describe("as admin", () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await signIn(context, baseURL!, "admin");
    const { sb } = await testUserClient("admin");
    const { count } = await sb.from("materials").select("id", { count: "exact", head: true }).like("title", "[E2E-ADMIN]%");
    test.skip(!count, "admin review fixtures not loaded (create three pending [E2E-ADMIN] materials by student2)");
  });

  test("queue lists pending uploads, sidebar shows all modules, no overflow at 1024", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await go(page, "/admin/review");
    await expect(page.getByRole("heading", { name: "Review queue" })).toBeVisible();
    for (const l of ["Overview", "Review queue", "Library", "Courses", "Reports", "Students", "Announcements", "Buhari health"]) await expect(page.getByRole("navigation", { name: "Admin" }).getByRole("link", { name: l })).toBeVisible();
    await expect(pick(page, "Approve me")).toContainText("PHY 101");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await go(page, "/admin/library");
    await expect(page.getByText("Coming soon")).toBeVisible();
  });

  test("request correction without a note is blocked", async ({ page }) => {
    await go(page, "/admin/review");
    await pick(page, "Blocked note").click();
    await page.getByRole("button", { name: /Request fix/ }).click();
    await page.getByRole("button", { name: "Send correction request" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Add a note" })).toBeVisible();
    const { sb } = await testUserClient("admin");
    const { data } = await sb.from("materials").select("status").eq("title", "[E2E-ADMIN] Blocked note").single();
    expect(data?.status).toBe("pending");
  });

  test("approve → in student library, notification + audit row written", async ({ page, browser, baseURL }) => {
    await go(page, "/admin/review");
    await pick(page, "Approve me").click();
    await expect(page.getByRole("button", { name: /^Approve/ })).toBeVisible();
    await page.getByRole("button", { name: /^Approve/ }).click();
    await expect(page.getByText("Approved — now in the library")).toBeVisible();
    await expect(pick(page, "Approve me")).toHaveCount(0);

    const { sb, userId } = await testUserClient("admin");
    const { data: m } = await sb.from("materials").select("id, status, reviewed_by, reviewed_at").eq("title", "[E2E-ADMIN] Approve me").single();
    expect(m).toMatchObject({ status: "approved", reviewed_by: userId });
    expect(m?.reviewed_at).toBeTruthy();
    const { data: audit } = await sb.from("audit_log").select("action, actor_id").eq("entity_id", m!.id);
    expect(audit?.[0]).toMatchObject({ action: "material.approved", actor_id: userId });

    const student = await browser.newContext({ baseURL });
    await signIn(student, baseURL!, "student2");
    const sp = await student.newPage();
    await go(sp, "/library?q=Approve%20me");
    await expect(sp.getByText("[E2E-ADMIN] Approve me")).toBeVisible();
    const { sb: s2 } = await testUserClient("student2");
    const { data: n } = await s2.from("notifications").select("type, link").eq("link", `/materials/${m!.id}`);
    expect(n?.[0]?.type).toBe("upload_approved");
    // a student can't write audit rows or read them
    const { data: leak } = await s2.from("audit_log").select("id");
    expect(leak ?? []).toHaveLength(0);
    await student.close();
  });

  test("reject with a reason → uploader sees it in My uploads", async ({ page, browser, baseURL }) => {
    await go(page, "/admin/review");
    await pick(page, "Reject me").click();
    await page.getByRole("button", { name: /^Reject/ }).click();
    await page.getByRole("button", { name: "Confirm reject" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Give a reason" })).toBeVisible();
    await page.getByLabel(/Reason for rejecting/).fill("Scan is unreadable e2e");
    await page.getByRole("button", { name: "Confirm reject" }).click();
    await expect(page.getByText("Rejected — the student was notified")).toBeVisible();

    const student = await browser.newContext({ baseURL });
    await signIn(student, baseURL!, "student2");
    const sp = await student.newPage();
    await go(sp, "/my-uploads");
    await expect(sp.locator("li", { hasText: "[E2E-ADMIN] Reject me" })).toContainText("Reason: Scan is unreadable e2e");
    await student.close();
    const { sb } = await testUserClient("admin");
    const { data } = await sb.from("audit_log").select("action").eq("action", "material.rejected");
    expect((data ?? []).length).toBeGreaterThan(0);
  });
});
