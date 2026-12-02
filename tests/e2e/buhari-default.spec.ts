import { expect, test } from "@playwright/test";
import { setStudentState, signIn, testUserClient } from "./auth";

test.use({ viewport: { width: 360, height: 800 } });

async function approvedMaterial() {
  const { sb } = await testUserClient("student2");
  const { data } = await sb.from("materials").select("id, title, course_id").eq("status", "approved").is("deleted_at", null).not("title", "like", "[E2E%").limit(1).maybeSingle();
  return data;
}

test("Ask Buhari opens on the last material the student opened", async ({ page, context, baseURL }) => {
  const m = await approvedMaterial();
  test.skip(!m, "no approved material");
  await setStudentState({ onboarded: true }, "student2");
  await signIn(context, baseURL!, "student2");
  await page.goto(`/materials/${m!.id}`);
  await page.waitForLoadState("networkidle");

  await page.goto("/buhari");
  await expect(page).toHaveURL(new RegExp(`/buhari/materials/${m!.id}\\?tab=ask`));
  await expect(page.getByRole("heading", { name: m!.title })).toBeVisible();

  await page.getByRole("link", { name: "Change" }).click();
  await expect(page).toHaveURL(/\/buhari\?pick=1/);
  await expect(page.getByText("Buhari will use")).toBeVisible(); // preselected, tools live
  await expect(page.getByRole("link", { name: "Quiz" })).toHaveAttribute("href", new RegExp(`/quiz/${m!.id}`));
  await expect(page.getByRole("button", { name: "Quiz" })).toHaveCount(0); // never a disabled, gated grid
});

test("a brand-new student gets a suggested material, not a locked screen", async ({ page, context, baseURL }) => {
  const m = await approvedMaterial();
  test.skip(!m, "no approved material");
  const { sb, userId } = await testUserClient("student2");
  await sb.from("material_progress").delete().eq("student_id", userId);
  await sb.from("chat_sessions").delete().eq("student_id", userId);
  await setStudentState({ onboarded: true, courseIds: [m!.course_id] }, "student2");
  await signIn(context, baseURL!, "student2");
  await page.goto("/buhari");
  await page.waitForLoadState("networkidle");
  await expect(page.getByText("Buhari will use")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Start with" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Quiz" })).toHaveCount(0);
});
