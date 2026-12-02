import { expect, test } from "@playwright/test";
import { setStudentState, signIn, testUserClient } from "./auth";

test.use({ viewport: { width: 360, height: 800 } });

test("dashboard ring, My courses card, Continue learning and My Learning agree", async ({ page, context, baseURL }) => {
  const { sb, userId } = await testUserClient("student2");
  const { data: m } = await sb.from("materials").select("id, course_id, page_count, courses(code)").eq("status", "approved").is("deleted_at", null).not("title", "like", "[E2E%").limit(1).maybeSingle();
  test.skip(!m, "no approved material");
  await setStudentState({ onboarded: true, courseIds: [m!.course_id] }, "student2");
  await sb.from("material_progress").delete().eq("student_id", userId);
  const { count: total } = await sb.from("materials").select("id", { count: "exact", head: true }).eq("course_id", m!.course_id).eq("status", "approved").is("deleted_at", null);
  const code = (m!.courses as unknown as { code: string }).code;

  await signIn(context, baseURL!, "student2");
  await page.goto(`/materials/${m!.id}`);
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: /Mark as completed/ }).click();
  await expect(page.getByText(/Marked as completed/).first()).toBeVisible();

  const expected = `1 of ${total} done`;
  await page.goto("/dashboard");
  await page.waitForLoadState("networkidle");
  await expect(page.locator(`a[href^="/courses/"]`, { hasText: code }).first()).toContainText(expected);
  const pct = Math.round((1 / total!) * 100);
  await expect(page.getByRole("img", { name: new RegExp(`^${pct}% of your courses`) })).toBeVisible();
  await expect(page.getByText(`1 of ${total} course materials`)).toBeVisible();

  await page.goto("/my-learning");
  await page.waitForLoadState("networkidle");
  await expect(page.locator("[data-count]", { hasText: `1/${total}` }).first()).toBeVisible();
  await sb.from("material_progress").delete().eq("student_id", userId);
});
