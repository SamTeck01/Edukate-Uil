import { expect, test } from "@playwright/test";
import { setStudentState, signIn, testUserClient } from "./auth";

test.use({ viewport: { width: 360, height: 800 } });

async function refs() {
  const { sb, userId } = await testUserClient();
  const { data: dept } = await sb.from("departments").select("id").eq("name", "Chemistry").single();
  const { data: phys } = await sb.from("departments").select("id").eq("name", "Physics").single();
  const { data: course } = await sb.from("courses").select("id").eq("code", "CHM 101").single();
  return { sb, userId, chem: dept!.id, phys: phys!.id, chm101: course!.id };
}

test.describe("S05 onboarding", () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await setStudentState({ onboarded: false, departmentId: null, level: null, courseIds: [] });
    await signIn(context, baseURL!);
  });
  test.afterAll(async () => { await setStudentState({ onboarded: true, courseIds: [] }); });

  test("dashboard sends a new student to onboarding", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/onboarding$/);
    await expect(page.getByText("Step 1 of 3")).toBeVisible();
  });

  test("full flow: fix details → courses match dept+level → select & save → welcome → dashboard", async ({ page }) => {
    const { sb, userId, chm101 } = await refs();
    await page.goto("/onboarding");
    await page.getByLabel("Full name").fill("E2E Student");
    await page.getByLabel("Department").selectOption({ label: "Chemistry" });
    await page.getByLabel("Level").selectOption("100");
    await page.getByRole("button", { name: "Continue" }).click();

    await expect(page.getByText(/Suggested for Chemistry, 100 level/)).toBeVisible();
    const list = page.getByRole("group", { name: "Courses" });
    await expect(list.getByRole("checkbox")).toHaveCount(1); // only CHM 101 is Chemistry 100-level
    await expect(list).toContainText("CHM 101");
    await expect(list).not.toContainText("PHY 101"); // other levels/departments are one tap away
    await expect(page.getByRole("button", { name: /Show all \d+ courses/ })).toBeVisible();

    await page.getByLabel("Search courses").fill("xyz");
    await expect(page.getByText(/No course matches/)).toBeVisible();
    await page.getByRole("button", { name: "Clear search" }).click();
    await page.getByLabel("Search courses").fill("chm101");
    await list.getByText("CHM 101").click();
    await page.getByRole("button", { name: "Continue with 1 course" }).click();

    await expect(page.getByRole("heading", { name: /Welcome, E2E/ })).toBeVisible();
    const { data: saved } = await sb.from("student_courses").select("course_id").eq("student_id", userId);
    expect(saved?.map((s) => s.course_id)).toEqual([chm101]);

    await page.getByRole("button", { name: "Go to my dashboard" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/dashboard$/); // not sent back
  });

  test("selections can be changed later (revisiting removes unticked courses)", async ({ page }) => {
    const { sb, userId, chem, chm101 } = await refs();
    await setStudentState({ onboarded: true, departmentId: chem, level: 100, courseIds: [chm101] });
    await page.goto("/onboarding?step=2");
    const box = page.getByRole("group", { name: "Courses" }).getByRole("checkbox");
    await expect(box).toBeChecked();
    await page.getByRole("group", { name: "Courses" }).getByText("CHM 101").click();
    await page.getByRole("button", { name: "Continue without courses" }).click();
    await expect(page.getByRole("heading", { name: /Welcome/ })).toBeVisible();
    const { data } = await sb.from("student_courses").select("course_id").eq("student_id", userId);
    expect(data).toEqual([]);
  });

  test("Skip for now is always available and never traps the student", async ({ page }) => {
    await page.goto("/onboarding");
    await page.getByRole("button", { name: "Skip for now" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.goto("/library");
    await expect(page).toHaveURL(/\/library$/);
  });

  test("course step without department/level falls back to step 1", async ({ page }) => {
    await page.goto("/onboarding?step=2");
    await expect(page.getByText("Step 1 of 3")).toBeVisible();
  });
});
