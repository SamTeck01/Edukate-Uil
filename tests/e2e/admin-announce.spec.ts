import { expect, test, type Page } from "@playwright/test";
import { signIn, testUserClient } from "./auth";

// T5.7 — A-07 Announcements, A-08 Buhari health. Accounts: "admin" and "student2" only. Data is tagged "[E2E-N]".
// The audience is a throwaway department that only student2 is in, so no real student is notified.
test.use({ viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false });
test.describe.configure({ mode: "serial" });

const go = async (page: Page, url: string) => { await page.goto(url); await page.waitForLoadState("networkidle"); };
const DEPT = "[E2E-N] Dept";
const TITLE = "[E2E-N] Timetable released";
const SCHEDULED = "[E2E-N] Later";
let deptId = "";
let prior: { department_id: string | null; level: number | null; onboarded: boolean } | null = null;

test.beforeAll(async () => {
  const admin = await testUserClient("admin");
  await admin.sb.from("announcements").delete().like("title", "[E2E-N]%");
  await admin.sb.from("departments").delete().eq("name", DEPT);
  const { data, error } = await admin.sb.from("departments").insert({ name: DEPT }).select("id").single();
  if (error) throw error;
  deptId = data.id;
  const s = await testUserClient("student2");
  const { data: p } = await s.sb.from("profiles").select("department_id, level, onboarded").eq("id", s.userId).single();
  prior = p;
  await s.sb.from("profiles").update({ department_id: deptId, onboarded: true }).eq("id", s.userId);
});

test.afterAll(async () => {
  const s = await testUserClient("student2");
  if (prior) await s.sb.from("profiles").update({ department_id: prior.department_id, onboarded: prior.onboarded }).eq("id", s.userId);
  await s.sb.from("notifications").update({ read_at: new Date().toISOString() }).eq("type", "announcement").like("title", "[E2E-N]%");
  const admin = await testUserClient("admin");
  await admin.sb.from("announcements").delete().like("title", "[E2E-N]%");
  await admin.sb.from("departments").delete().eq("id", deptId);
});

test("student gets 403 and cannot call announcement or health RPCs", async ({ context, baseURL, page }) => {
  await signIn(context, baseURL!, "student2");
  for (const path of ["/admin/announcements", "/admin/buhari"]) {
    await go(page, path);
    await expect(page.getByRole("heading", { name: "You don’t have access" })).toBeVisible();
  }
  const { sb } = await testUserClient("student2");
  const a = await sb.rpc("create_announcement", { p_title: "[E2E-N] nope", p_body: "nope", p_audience: "all", p_department: null, p_level: null, p_scheduled: null });
  expect(a.error).not.toBeNull();
  expect((await sb.rpc("admin_buhari_health")).error).not.toBeNull();
  expect((await sb.rpc("admin_unindexed_materials")).error).not.toBeNull();
});

test("admin validates, sends to a department and sees history", async ({ context, baseURL, page }) => {
  await signIn(context, baseURL!, "admin");
  await go(page, "/admin/announcements");
  await expect(page.getByRole("heading", { name: "Announcements", level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Send now" }).click();
  await expect(page.getByRole("form", { name: "New announcement" }).getByRole("alert")).toContainText("title");
  await page.getByLabel("Title").fill(TITLE);
  await page.getByLabel("Message").fill("The exam timetable is now on the Exams page.");
  await page.getByLabel("Audience").selectOption("department");
  await page.getByRole("button", { name: "Send now" }).click();
  await expect(page.getByRole("form", { name: "New announcement" }).getByRole("alert")).toContainText("department");
  await page.locator("select[name=department]").selectOption(deptId);
  await page.getByRole("button", { name: "Send now" }).click();
  const card = page.locator(`[data-announcement="${TITLE}"]`);
  await expect(card).toBeVisible();
  await expect(card).toContainText("Sent");
  await expect(card).toContainText("1 recipients");
});

test("admin can schedule and cancel", async ({ context, baseURL, page }) => {
  await signIn(context, baseURL!, "admin");
  await go(page, "/admin/announcements");
  await page.getByLabel("Title").fill(SCHEDULED);
  await page.getByLabel("Message").fill("Scheduled for the future.");
  await page.getByLabel("Audience").selectOption("department");
  await page.locator("select[name=department]").selectOption(deptId);
  await page.getByLabel("Schedule for later").check();
  await page.getByLabel("Send at (Lagos time)").fill("2030-01-01T09:00");
  await page.getByRole("button", { name: "Schedule announcement" }).click();
  const card = page.locator(`[data-announcement="${SCHEDULED}"]`);
  await expect(card).toContainText("Scheduled");
  await card.getByRole("button", { name: "Cancel and archive" }).click();
  await expect(card).toContainText("Archived");
});

test("student sees the announcement; archiving hides it", async ({ context, baseURL, page }) => {
  await signIn(context, baseURL!, "student2");
  await go(page, "/notifications");
  await expect(page.locator(`[data-announcement-card="${TITLE}"]`)).toBeVisible();
  await expect(page.getByText(TITLE).first()).toBeVisible();
  await go(page, "/dashboard");
  await expect(page.locator(`[data-announcement-card="${TITLE}"]`)).toBeVisible();

  const admin = await testUserClient("admin");
  const { error } = await admin.sb.rpc("archive_announcement", { p_id: (await admin.sb.from("announcements").select("id").eq("title", TITLE).single()).data!.id });
  expect(error).toBeNull();
  await go(page, "/dashboard");
  await expect(page.locator(`[data-announcement-card="${TITLE}"]`)).toHaveCount(0);
});

test("admin sees Buhari health with aggregates only", async ({ context, baseURL, page }) => {
  await signIn(context, baseURL!, "admin");
  await go(page, "/admin/buhari");
  await expect(page.getByRole("heading", { name: "Buhari health", level: 1 })).toBeVisible();
  await expect(page.getByTestId("buhari-stats")).toContainText("Questions asked");
  await expect(page.getByText("aren’t logged yet")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Materials Buhari can’t read yet" })).toBeVisible();
  // The overview card links here.
  await go(page, "/admin");
  await page.locator('a[href="/admin/buhari"]').first().click();
  await expect(page).toHaveURL(/\/admin\/buhari/);
});
