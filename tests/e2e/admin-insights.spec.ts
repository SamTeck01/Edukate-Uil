import { expect, test, type Page } from "@playwright/test";
import { account, signIn, testUserClient } from "./auth";

// T5.6 — A-01 Overview, A-05 Reports, A-06 Students. Accounts: "admin" and "student2" only. Seeded rows are tagged "[E2E-A]".
test.use({ viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false });
test.describe.configure({ mode: "serial" });

const go = async (page: Page, url: string) => { await page.goto(url); await page.waitForLoadState("networkidle"); };
const TAG = "[E2E-A] scan is unreadable";
let studentId = "";
let seededMaterial = "";

test.afterAll(async () => {
  // Always restore student2: unsuspended, plain student.
  const { sb } = await testUserClient("admin");
  if (seededMaterial) await sb.from("materials").delete().eq("id", seededMaterial); // cascades the seeded report
  if (studentId) {
    await sb.rpc("set_suspended", { p_user: studentId, p_suspend: false });
    await sb.rpc("set_user_role", { p_user: studentId, p_role: "student" });
  }
});

test("student gets 403 on every admin insights page", async ({ context, baseURL, page }) => {
  await signIn(context, baseURL!, "student2");
  for (const path of ["/admin", "/admin/reports", "/admin/students"]) {
    await go(page, path);
    await expect(page.getByRole("heading", { name: "You don’t have access" })).toBeVisible();
  }
  const { sb } = await testUserClient("student2");
  for (const rpc of ["admin_overview", "admin_students", "admin_reports"] as const) {
    const { error } = await sb.rpc(rpc as "admin_overview");
    expect(error?.code).toBe("42501");
  }
});

test.describe("as admin", () => {
  test.beforeEach(async ({ context, baseURL }) => { await signIn(context, baseURL!, "admin"); });

  test("overview numbers match the database and cards link to lists", async ({ page }) => {
    const { sb } = await testUserClient("admin");
    const { data: course } = await sb.from("courses").select("id").limit(1).single();
    const { data: mat, error: me } = await sb.from("materials").insert({ title: "[E2E-A] material", course_id: course!.id, material_type: "lecture_note", file_path: "e2e-a/x.pdf", file_name: "x.pdf", file_size: 1000, mime_type: "application/pdf", file_hash: "e2e-a-" + Date.now(), status: "approved" }).select("id").single();
    expect(me).toBeNull();
    seededMaterial = mat!.id;
    const s2 = await testUserClient("student2");
    studentId = s2.userId;
    await s2.sb.from("material_reports").insert({ material_id: mat!.id, reporter_id: s2.userId, reason: TAG, details: "[E2E-A] seeded" });

    const [pending, reports, fb, students] = await Promise.all([
      sb.from("materials").select("id", { count: "exact", head: true }).eq("status", "pending"),
      sb.from("material_reports").select("id", { count: "exact", head: true }).eq("resolved", false),
      sb.from("feedback").select("id", { count: "exact", head: true }).in("category", ["incorrect_material", "broken_document", "ai_response"]).neq("status", "resolved"),
      sb.from("profiles").select("id", { count: "exact", head: true }).eq("role", "student").gte("created_at", new Date(Date.now() - 7 * 864e5).toISOString()),
    ]);
    await go(page, "/admin");
    const val = (id: string) => page.locator(`[data-stat="${id}"] [data-value]`);
    await expect(val("pending")).toHaveText(String(pending.count));
    await expect(val("reports")).toHaveText(String((reports.count ?? 0) + (fb.count ?? 0)));
    await expect(val("students")).toHaveText(String(students.count));
    await expect(val("buhari")).toHaveText(/^\d+$/);
    await expect(page.locator('[data-stat="reports"]')).toHaveAttribute("href", "/admin/reports?status=open");
    await expect(page.locator('[data-stat="pending"]')).toHaveAttribute("href", "/admin/review");
    await expect(page.getByRole("heading", { name: "Recent activity" })).toBeVisible();
  });

  test("resolving a report notifies the reporter and is audit-logged", async ({ page }) => {
    await go(page, "/admin/reports?status=open");
    const card = page.locator("[data-report]").filter({ hasText: TAG });
    await expect(card).toHaveCount(1);
    await card.getByRole("button", { name: "Mark resolved" }).click();
    await card.getByRole("button", { name: "Resolve and notify" }).click();
    await expect(card.getByRole("alert")).toContainText("note"); // note required
    await card.getByLabel("Note to the reporter").fill("[E2E-A] replaced the file");
    await card.getByRole("button", { name: "Resolve and notify" }).click();
    await expect(page.locator("[data-report]").filter({ hasText: TAG })).toHaveCount(0);

    const s2 = await testUserClient("student2");
    const { data: n } = await s2.sb.from("notifications").select("title, body").eq("type", "report_resolved").eq("body", "[E2E-A] replaced the file");
    expect(n?.length).toBeGreaterThan(0);
    const { sb } = await testUserClient("admin");
    const { data: a } = await sb.from("audit_log").select("id").eq("action", "report.resolved").contains("details", { note: "[E2E-A] replaced the file" });
    expect(a?.length).toBeGreaterThan(0);
    await go(page, "/admin/reports?status=resolved");
    await expect(page.locator("[data-report]").filter({ hasText: TAG })).toContainText("[E2E-A] replaced the file");
  });

  test("suspending student2 blocks access; unsuspending restores it", async ({ page, browser, baseURL }) => {
    await go(page, `/admin/students?q=${encodeURIComponent(account("student2").email)}`);
    const row = page.locator("[data-student]");
    await expect(row).toHaveCount(1);
    await row.getByRole("button").first().click();
    await expect(row).not.toContainText("Private");
    await expect(row.getByText("Uploads")).toBeVisible();
    await row.getByRole("button", { name: "Suspend" }).click();
    await expect(row.getByText("Suspended", { exact: true })).toBeVisible();

    const ctx = await browser.newContext();
    await signIn(ctx, baseURL!, "student2");
    const p2 = await ctx.newPage();
    await p2.goto("/dashboard");
    await expect(p2).toHaveURL(/\/login\?suspended=1/);
    await expect(p2.getByText("This account is suspended")).toBeVisible();
    await ctx.close();

    await go(page, `/admin/students?q=${encodeURIComponent(account("student2").email)}`);
    await row.getByRole("button").first().click();
    await row.getByRole("button", { name: "Unsuspend" }).click();
    await expect(row.getByText("Suspended", { exact: true })).toHaveCount(0);

    const ctx2 = await browser.newContext();
    await signIn(ctx2, baseURL!, "student2");
    const p3 = await ctx2.newPage();
    await p3.goto("/dashboard");
    await expect(p3).toHaveURL(/\/dashboard/);
    await ctx2.close();
  });

  test("admin sees role control; moderators cannot change roles (server check)", async ({ page }) => {
    await go(page, `/admin/students?q=${encodeURIComponent(account("student2").email)}`);
    await page.locator("[data-student]").getByRole("button").first().click();
    await expect(page.getByLabel(/Role for/)).toBeVisible();

    const { sb: admin } = await testUserClient("admin");
    const { data: me } = await admin.from("profiles").select("id").eq("role", "admin").limit(1).single();
    await admin.rpc("set_user_role", { p_user: studentId, p_role: "moderator" });
    const s2 = await testUserClient("student2");
    const roleTry = await s2.sb.rpc("set_user_role", { p_user: studentId, p_role: "admin" });
    expect(roleTry.error?.code).toBe("42501");
    const direct = await s2.sb.from("profiles").update({ role: "admin" }).eq("id", s2.userId);
    expect(direct.error).not.toBeNull();
    const susp = await s2.sb.rpc("set_suspended", { p_user: me!.id, p_suspend: true });
    expect(susp.error?.code).toBe("42501");
    await admin.rpc("set_user_role", { p_user: studentId, p_role: "student" });
  });
});
