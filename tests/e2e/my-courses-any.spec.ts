import { expect, test } from "@playwright/test";
import { setStudentState, signIn, testUserClient } from "./auth";

test.use({ viewport: { width: 360, height: 800 } });

test("My courses: search and add a course outside your own department/level, then it shows on the dashboard", async ({ page, context, baseURL }) => {
  await setStudentState({ onboarded: true, level: 100 }, "student2");
  await signIn(context, baseURL!, "student2");
  const { sb, userId } = await testUserClient("student2");
  const { data: me } = await sb.from("profiles").select("level, department_id").eq("id", userId).single();
  const { data: all } = await sb.from("courses").select("id, code, level, department_id").is("archived_at", null);
  const other = (all ?? []).find((c) => c.level !== me?.level || c.department_id !== me?.department_id);
  test.skip(!other, "no course outside the student's own department + level");
  await sb.from("student_courses").delete().eq("student_id", userId).eq("course_id", other!.id);

  await page.goto("/profile/courses");
  await page.waitForLoadState("networkidle");
  await expect(page.getByText(/Search to add|Search and add any course/)).toBeVisible();
  await page.getByLabel("Search courses").fill(other!.code);
  const row = page.locator("label", { hasText: other!.code });
  await expect(row).toBeVisible();
  await expect(row).toContainText(/level/);
  await row.click();
  await expect(row.getByRole("checkbox")).toBeChecked();
  await page.getByRole("button", { name: /^Save \d+ course/ }).click();
  await expect(page).toHaveURL(/\/profile(\?|$)/);
  await expect(page.getByText(/saved|updated/i).first()).toBeVisible();
  const { data: saved } = await sb.from("student_courses").select("course_id").eq("student_id", userId).eq("course_id", other!.id);
  expect(saved).toHaveLength(1);

  await page.goto("/dashboard");
  await page.waitForLoadState("networkidle");
  await expect(page.getByText(other!.code).first()).toBeVisible();
  await sb.from("student_courses").delete().eq("student_id", userId).eq("course_id", other!.id);
});
