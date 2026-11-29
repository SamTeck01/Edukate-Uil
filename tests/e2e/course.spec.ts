import { expect, test, type Page } from "@playwright/test";
import { setStudentState, signIn, testUserClient } from "./auth";

test.use({ viewport: { width: 360, height: 800 } });
const go = async (page: Page, url: string) => { await page.goto(url); await page.waitForLoadState("networkidle"); };

test.describe("S08 course page", () => {
  test.beforeEach(async ({ context, baseURL, page }) => {
    await setStudentState({ onboarded: true, courseIds: [] });
    const { sb, userId } = await testUserClient();
    await sb.from("material_progress").delete().eq("student_id", userId);
    await signIn(context, baseURL!);
    await go(page, "/courses/CHM101");
    test.skip((await page.getByText("[E2E] Lecture 1: Atoms").count()) === 0, "course fixtures not loaded");
  });
  test.afterAll(async () => {
    const { sb, userId } = await testUserClient();
    await sb.from("material_progress").delete().eq("student_id", userId);
    await setStudentState({ onboarded: true, courseIds: [] });
  });

  test("accurate course info; only this course's approved materials, grouped by type", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("General Chemistry I");
    for (const t of ["CHM 101", "Chemistry", "100 level", "first semester", "3 materials"]) await expect(page.getByText(t, { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Lecture notes" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Past questions" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Slides" })).toHaveCount(0); // categories only when relevant
    await expect(page.getByText("[E2E] Pending notes")).toHaveCount(0);
    await expect(page.getByText("[E2E] Physics lecture")).toHaveCount(0);
  });

  test("shows real reading progress", async ({ page }) => {
    const { sb, userId } = await testUserClient();
    const { data: m } = await sb.from("materials").select("id").eq("title", "[E2E] Lecture 1: Atoms").single();
    await sb.from("material_progress").insert({ student_id: userId, material_id: m!.id, status: "in_progress", last_page: 5 });
    await go(page, "/courses/CHM101");
    await expect(page.getByRole("link", { name: /Lecture 1: Atoms/ })).toContainText("20 pages · 25% read");
    await expect(page.getByRole("link", { name: /Lecture 2: Bonding/ })).toContainText("not started");
  });

  test("search within the course and type tabs", async ({ page }) => {
    await page.getByRole("button", { name: "Search in course" }).click();
    await expect(page.getByLabel("Search in this course")).toBeFocused();
    await page.getByLabel("Search in this course").fill("bonding");
    await expect(page.getByRole("link", { name: /Lecture 2: Bonding/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Lecture 1: Atoms/ })).toHaveCount(0);
    await page.getByRole("button", { name: "Clear search" }).click();
    await page.getByRole("tab", { name: "Past questions 1" }).click();
    await expect(page.getByRole("heading", { name: "Lecture notes" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /2024\/2025 exam/ })).toBeVisible();
  });

  test("add to and remove from My Courses", async ({ page }) => {
    await page.getByRole("button", { name: "Add to my courses" }).click();
    await expect(page.getByText("CHM 101 added to My Courses")).toBeVisible();
    await go(page, "/dashboard");
    await expect(page.getByRole("link", { name: /CHM 101/ }).first()).toBeVisible();
    await go(page, "/courses/CHM101");
    await page.getByRole("button", { name: "In my courses" }).click();
    await expect(page.getByText("CHM 101 removed from My Courses")).toBeVisible();
  });

  test("open a material, back to library; empty course + unknown course states", async ({ page }) => {
    await page.getByRole("link", { name: /Lecture 1: Atoms/ }).click();
    await expect(page).toHaveURL(/\/materials\//);
    await go(page, "/courses/CHM101");
    await page.getByRole("link", { name: "Back to library" }).click();
    await expect(page).toHaveURL(/\/library$/);
    await go(page, "/courses/MAT111");
    await expect(page.getByRole("heading", { name: "No materials yet" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Upload a material" })).toBeVisible();
    await go(page, "/courses/XYZ999");
    await expect(page.getByRole("heading", { name: "Course not found" })).toBeVisible();
  });

  test("lowercase code in the URL works; no overflow", async ({ page }) => {
    await go(page, "/courses/chm101");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("General Chemistry I");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
});
