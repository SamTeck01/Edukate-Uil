import { expect, test } from "@playwright/test";
import { setStudentState, signIn, testUserClient } from "./auth";

test.use({ viewport: { width: 360, height: 800 } });

async function chem() {
  const { sb, userId } = await testUserClient();
  const { data: dept } = await sb.from("departments").select("id").eq("name", "Chemistry").single();
  const { data: course } = await sb.from("courses").select("id").eq("code", "CHM 101").single();
  return { sb, userId, dept: dept!.id, course: course!.id };
}

test.describe("S06 dashboard", () => {
  test.afterAll(async () => {
    const { sb, userId } = await testUserClient();
    await sb.from("material_progress").delete().eq("student_id", userId);
    await setStudentState({ onboarded: true, courseIds: [] });
  });

  test("new student: correct identity, every section has an empty state with a next step", async ({ page, context, baseURL }) => {
    const { dept, sb, userId } = await chem();
    await sb.from("material_progress").delete().eq("student_id", userId);
    await setStudentState({ onboarded: true, departmentId: dept, level: 100, courseIds: [] });
    await signIn(context, baseURL!);
    await page.goto("/dashboard");
    await expect(page.getByRole("link", { name: /Hello, E2E/ })).toBeVisible();
    await expect(page.getByText("Chemistry · 100 level")).toBeVisible();
    await expect(page.getByRole("link", { name: "Ask Buhari" }).first()).toBeVisible(); // key action above the fold
    await expect(page.getByRole("link", { name: "Add courses" })).toBeVisible();
    await expect(page.getByText(/Materials you open will appear here/)).toBeVisible();
    await expect(page.getByText(/progress starts when you open/)).toBeVisible();
    await expect(page.getByRole("link", { name: "Ask Buhari" }).first()).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

  test("with real activity: course card count, continue learning, new materials, stats", async ({ page, context, baseURL }) => {
    const { sb, userId, dept, course } = await chem();
    const { data: mat } = await sb.from("materials").select("id, title, page_count").eq("course_id", course).eq("status", "approved").not("page_count", "is", null).limit(1).maybeSingle();
    test.skip(!mat, "needs an approved CHM 101 material with a page count (test fixture)");
    await setStudentState({ onboarded: true, departmentId: dept, level: 100, courseIds: [course] });
    const lastPage = Math.max(1, Math.floor(mat!.page_count! / 4));
    await sb.from("material_progress").upsert({ student_id: userId, material_id: mat!.id, status: "in_progress", last_page: lastPage, last_accessed_at: new Date().toISOString() });
    await signIn(context, baseURL!);
    await page.goto("/dashboard");

    const courseCard = page.getByRole("link", { name: /CHM 101/ }).first();
    await expect(courseCard).toContainText(/\d+ of \d+ done|No materials yet/);
    await expect(courseCard).toHaveAttribute("href", "/courses/CHM101");

    const cont = page.locator("section", { has: page.getByRole("heading", { name: "Continue learning" }) });
    await expect(cont).toContainText(mat!.title);
    await expect(cont).toContainText(`page ${lastPage} of ${mat!.page_count}`);
    await expect(cont.getByRole("progressbar")).toHaveAttribute("aria-valuenow", String(Math.round((lastPage / mat!.page_count!) * 100)));
    await expect(cont.getByRole("link", { name: "Continue" })).toHaveAttribute("href", `/materials/${mat!.id}`);

    const fresh = page.locator("section", { has: page.getByRole("heading", { name: "New in your courses" }) });
    await expect(fresh).toContainText(mat!.title);

    const stats = page.locator("section", { has: page.getByRole("heading", { name: "Your progress" }) });
    await expect(stats.getByRole("img")).toHaveAccessibleName(/^0% of (the materials|your courses’ materials)/);
    await expect(stats).toContainText("Quizzes taken");

    await courseCard.click();
    await expect(page).toHaveURL(/\/courses\/CHM101$/);
  });

  test("another student's data never appears", async ({ page, context, baseURL }) => {
    await setStudentState({ onboarded: true });
    await signIn(context, baseURL!);
    await page.goto("/dashboard");
    await expect(page.getByText("Student B")).toHaveCount(0);
  });
});
