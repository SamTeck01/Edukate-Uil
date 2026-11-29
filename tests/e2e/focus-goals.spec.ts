import { expect, test } from "@playwright/test";
import { setStudentState, signIn, testUserClient } from "./auth";

test.use({ viewport: { width: 360, height: 800 } });
test.describe.configure({ mode: "serial" });

const ACC = "student2" as const;
const lagosToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());

async function cleanup() {
  const { sb, userId } = await testUserClient(ACC);
  await sb.from("exams").delete().eq("student_id", userId);
  await sb.from("focus_sessions").delete().eq("student_id", userId);
  await sb.from("user_settings").update({ weekly_goal: null }).eq("user_id", userId);
  await sb.from("activity_events").delete().eq("student_id", userId).eq("type", "focus_completed"); // no delete policy → best effort
}

test.describe("A5 / A6 / A9", () => {
  test.beforeAll(async () => {
    const { sb } = await testUserClient(ACC);
    const { data: dept } = await sb.from("departments").select("id").eq("name", "Chemistry").single();
    const { data: course } = await sb.from("courses").select("id").eq("code", "CHM 101").single();
    await setStudentState({ onboarded: true, departmentId: dept!.id, level: 100, courseIds: [course!.id] }, ACC);
    await cleanup();
  });
  test.afterAll(async () => { await cleanup(); await setStudentState({ onboarded: true, courseIds: [] }, ACC); });
  test.beforeEach(async ({ context, baseURL }) => { await signIn(context, baseURL!, ACC); });

  test("A9: personal exam date shows the countdown, can be removed", async ({ page }) => {
    await page.goto("/exams");
    const row = page.locator('[data-course="CHM 101"]');
    await row.locator('input[type="date"]').fill(lagosToday());
    await row.getByRole("button", { name: "Save" }).click();
    await expect(row.getByRole("button", { name: /Remove CHM 101/ })).toBeVisible();
    await page.goto("/dashboard");
    await expect(page.getByTestId("exam-tile")).toContainText("Today");
    await expect(page.getByTestId("exam-tile")).toContainText("CHM 101");
    await page.goto("/exams");
    await row.getByRole("button", { name: /Remove CHM 101/ }).click();
    await expect(row.getByRole("button", { name: /Remove CHM 101/ })).toHaveCount(0);
    await page.goto("/dashboard");
    await expect(page.getByTestId("exam-tile")).not.toContainText("CHM 101");
  });

  test("A5: a focus session survives reload, stop records a row", async ({ page }) => {
    await page.addInitScript(() => {
      if (!localStorage.getItem("edukate:focus")) {
        const t = Date.now() - 2 * 60_000;
        localStorage.setItem("edukate:focus", JSON.stringify({ status: "running", startedAt: t, startMs: t, accumulatedMs: 0, durationMin: 25, materialId: null }));
      }
    });
    await page.goto("/focus");
    await expect(page.getByTestId("focus-time")).toHaveText(/^2[23]:\d\d$/);
    await page.reload();
    await expect(page.getByTestId("focus-time")).toHaveText(/^2[23]:\d\d$/);
    await page.getByRole("button", { name: "Stop" }).click();
    await expect(page.getByText(/Session saved\. 2 minutes focused/)).toBeVisible();
    const { sb, userId } = await testUserClient(ACC);
    const { data } = await sb.from("focus_sessions").select("minutes, completed").eq("student_id", userId);
    expect(data).toEqual([{ minutes: 2, completed: false }]);
  });

  test("A6: setting a goal drives the dashboard gauge; reminder is created once per day", async ({ page }) => {
    await page.goto("/settings");
    await page.getByLabel("Materials per week").fill("30");
    await page.getByRole("button", { name: "Save goal" }).click();
    await expect(page.getByRole("button", { name: "Remove" })).toBeVisible();
    await page.goto("/dashboard");
    await expect(page.getByText("of weekly goal: 30 materials")).toBeVisible();
    await page.goto("/dashboard"); // second visit the same day must not add another reminder
    const { sb, userId } = await testUserClient(ACC);
    const { data } = await sb.from("notifications").select("created_at").eq("user_id", userId).eq("type", "goal_reminder");
    const today = (d: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date(d)) === lagosToday();
    expect((data ?? []).filter((r) => today(r.created_at))).toHaveLength(1);
  });
});
