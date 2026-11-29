import { expect, test } from "@playwright/test";
import { signIn, testUserClient } from "./auth";

// Fixture (SQL): "student" has attempts 50% and 80% on "[E2E-G] buhari history"; "student2" has one 1/5 (20%) that must never show for "student".
test.use({ viewport: { width: 360, height: 800 } });

test("S18 quiz history: own attempts only, newest first, per-material best/latest, opens results", async ({ page, context, baseURL }) => {
  await signIn(context, baseURL!);
  await page.goto("/quiz-history");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { name: "Quiz history" })).toBeVisible();
  const list = page.getByRole("region", { name: "All attempts" }).getByRole("link");
  await expect(list.first()).toContainText("8/10");
  await expect(list.first()).toContainText("[E2E-G]");
  await expect(page.getByText(/best 80%/)).toBeVisible();
  await expect(page.getByText(/up 30% on the previous/)).toBeVisible();
  await expect(page.getByText("1/5")).toHaveCount(0); // student2's attempt
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.getByRole("group", { name: "Filter by course" }).getByRole("button").nth(1).click();
  await expect(list.first()).toContainText("[E2E-G]");
  await list.first().click();
  await expect(page).toHaveURL(/\/quiz\/[0-9a-f-]+\/results\/[0-9a-f-]+/);
});

test("RLS: another account cannot read this student's attempts", async () => {
  const { sb: s1, userId } = await testUserClient("student");
  const { sb: s2 } = await testUserClient("student2");
  const own = await s1.from("quiz_attempts").select("id, student_id");
  expect(own.data!.length).toBeGreaterThanOrEqual(2);
  expect(own.data!.every((r) => r.student_id === userId)).toBe(true);
  const other = await s2.from("quiz_attempts").select("id, student_id");
  expect(other.data!.every((r) => r.student_id !== userId)).toBe(true);
});

test.beforeEach(async () => {
  const { sb } = await testUserClient("admin");
  const { count } = await sb.from("materials").select("id", { count: "exact", head: true }).like("title", "[E2E-G]%");
  test.skip(!count, "[E2E-G] fixture not loaded");
});
