import { expect, test, type Page } from "@playwright/test";
import { setStudentState, signIn, testUserClient } from "./auth";

test.use({ viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false });
test.describe.configure({ mode: "serial" });

const go = async (page: Page, url: string) => { await page.goto(url); await page.waitForLoadState("networkidle"); };
const row = (page: Page, code: string) => page.getByTestId(`course-${code}`);

let dept = { id: "", name: "" };
let original: { department_id: string | null; level: number | null; onboarded: boolean } = { department_id: null, level: null, onboarded: true };

async function cleanup() {
  const { sb } = await testUserClient("admin");
  await sb.from("courses").delete().like("code", "ZZZ 9%");
}

test.beforeAll(async () => {
  await cleanup();
  const { sb } = await testUserClient("admin");
  const { data } = await sb.from("departments").select("id, name").is("archived_at", null).order("name");
  dept = (data ?? []).find((d) => d.name === "Chemistry") ?? (data ?? [])[0];
  const s2 = await testUserClient("student2");
  const { data: p } = await s2.sb.from("profiles").select("department_id, level, onboarded").eq("id", s2.userId).single();
  original = { department_id: p?.department_id ?? null, level: p?.level ?? null, onboarded: p?.onboarded ?? true };
  await s2.sb.auth.signOut({ scope: "local" });
});
test.afterAll(async () => {
  await cleanup();
  await setStudentState({ onboarded: original.onboarded, departmentId: original.department_id, level: original.level, courseIds: [] }, "student2");
});

test("student gets the 403 screen", async ({ context, baseURL, page }) => {
  await signIn(context, baseURL!, "student2");
  await go(page, "/admin/courses");
  await expect(page.getByRole("heading", { name: /don’t have access|Access denied/ })).toBeVisible();
  await expect(page.getByText("Bulk import")).toHaveCount(0);
});

test.describe("as admin", () => {
  test.beforeEach(async ({ context, baseURL }) => { await signIn(context, baseURL!, "admin"); });

  test("add a course, then a duplicate code (any case/spacing) is rejected", async ({ page }) => {
    await go(page, "/admin/courses");
    const form = page.getByRole("region", { name: "Course form" });
    await form.getByLabel("Code").fill("ZZZ 901");
    await form.getByLabel("Title").fill("[E2E-C] Test course");
    await form.getByLabel("Department").selectOption(dept.id);
    await form.getByLabel("Level").selectOption("100");
    await form.getByRole("button", { name: "Add course" }).click();
    await expect(row(page, "ZZZ901")).toBeVisible();
    await form.getByLabel("Code").fill("zzz901");
    await form.getByLabel("Title").fill("[E2E-C] Duplicate");
    await form.getByLabel("Department").selectOption(dept.id);
    await form.getByRole("button", { name: "Add course" }).click();
    await expect(form.getByRole("alert")).toContainText("already exists");
    await expect(page.getByTestId("course-ZZZ901")).toHaveCount(1);
  });

  test("CSV preview shows row errors and only valid rows are saved", async ({ page }) => {
    await go(page, "/admin/courses");
    const csv = [
      "code,title,department,level,semester",
      `ZZZ 902,[E2E-C] Good row,${dept.name},100,first`,
      "ZZZ 903,[E2E-C] Bad dept,Nowhere,100,first",
      `zzz902,[E2E-C] Duplicate in file,${dept.name},100,first`,
      `ZZZ 904,[E2E-C] Bad level,${dept.name},150,second`,
    ].join("\n");
    await page.getByLabel("CSV text").fill(csv);
    await page.getByRole("button", { name: "Preview" }).click();
    const prev = page.getByTestId("import-preview");
    await expect(prev).toContainText("1 valid, 3 with errors");
    await expect(page.getByTestId("import-row-bad")).toHaveCount(3);
    await expect(prev).toContainText("Unknown department");
    await expect(prev).toContainText("Duplicate course code");
    await expect(page.getByTestId("course-ZZZ902")).toHaveCount(0); // nothing saved by previewing
    await page.getByRole("button", { name: /Import 1 valid row/ }).click();
    await expect(page.getByTestId("import-report")).toContainText("Imported 1 course");
    await expect(page.getByTestId("import-report")).toContainText("Line 3");
    await expect(row(page, "ZZZ902")).toBeVisible();
    await expect(row(page, "ZZZ903")).toHaveCount(0);
    await expect(row(page, "ZZZ904")).toHaveCount(0);
  });

  test("official exam date is saved (Africa/Lagos)", async ({ page }) => {
    await go(page, "/admin/courses");
    const r = row(page, "ZZZ901");
    await r.getByLabel("Exam date for ZZZ 901").fill("2027-02-10T09:30");
    await r.getByRole("button", { name: "Save" }).first().click();
    await expect(page.getByText("Exam date saved")).toBeVisible();
    const { sb } = await testUserClient("admin");
    const { data: c } = await sb.from("courses").select("id").eq("code", "ZZZ 901").single();
    const { data: ex } = await sb.from("exams").select("exam_at, student_id").eq("course_id", c!.id);
    expect(ex).toHaveLength(1);
    expect(ex![0].student_id).toBeNull();
    expect(new Date(ex![0].exam_at).toISOString()).toBe("2027-02-10T08:30:00.000Z");
    await go(page, "/admin/courses");
    await expect(row(page, "ZZZ901").getByLabel("Exam date for ZZZ 901")).toHaveValue("2027-02-10T09:30");
  });

  test("archiving hides the course from a student's onboarding list", async ({ page, browser, baseURL }) => {
    await setStudentState({ onboarded: true, departmentId: dept.id, level: 100, courseIds: [] }, "student2");
    const sctx = await browser.newContext();
    await signIn(sctx, baseURL!, "student2");
    const sp = await sctx.newPage();
    await go(sp, "/onboarding?step=2");
    await expect(sp.getByRole("group", { name: "Courses" })).toContainText("ZZZ 901");
    await go(page, "/admin/courses");
    await row(page, "ZZZ901").getByRole("button", { name: "Archive" }).click();
    await expect(page.getByText("Course archived")).toBeVisible();
    await go(sp, "/onboarding?step=2");
    await expect(sp.locator("body")).not.toContainText("ZZZ 901");
    await sctx.close();
  });
});
