import { createHash, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import type { Database } from "../../lib/supabase/types";
import { signIn } from "./auth";

// Fixture: an approved "[E2E-F]" material with a ready ingest status and a seeded deck/quiz (generation itself is covered by unit tests).
const admin = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
let materialId = "";

test.beforeAll(async () => {
  const { error: authErr } = await admin.auth.signInWithPassword({ email: process.env.E2E_ADMIN_EMAIL!, password: process.env.E2E_ADMIN_PASSWORD! });
  if (authErr) throw authErr;
  const { data: u } = await admin.auth.getUser();
  const { data: course } = await admin.from("courses").select("id").limit(1).single();
  const key = `e2e-flash/${randomUUID()}.pdf`;
  const { data: m, error } = await admin.from("materials").insert({
    title: "[E2E-F] flashcards quiz", course_id: course!.id, material_type: "lecture_note", file_path: key, file_name: "f.pdf", file_size: 10,
    mime_type: "application/pdf", file_hash: createHash("sha256").update(key).digest("hex"), page_count: 3, uploader_id: u.user!.id, status: "approved",
  }).select("id").single();
  if (error) throw error;
  materialId = m!.id;
  await admin.rpc("set_ingest_status", { p_material: materialId, p_status: "ready" });
  const cards = Array.from({ length: 4 }, (_, i) => ({ front: `Front ${i}`, back: `Back ${i}`, page: 1 }));
  const qs = Array.from({ length: 6 }, (_, i) => ({ question: `Fixture question ${i}?`, options: [`W${i}`, `Right${i}`, `X${i}`, `Y${i}`], correct_index: 1, explanation: `Because ${i}.`, topic: "Fixture topic", page: 2 }));
  expect((await admin.rpc("save_flashcards", { p_material: materialId, p_cards: cards })).error).toBeNull();
  expect((await admin.rpc("save_quiz_questions", { p_material: materialId, p_questions: qs })).error).toBeNull();
});

test.afterAll(async () => {
  if (materialId) await admin.from("materials").delete().eq("id", materialId); // cards, questions, reviews, attempts cascade
});

test("flip + rating schedules a review; the rated card leaves today's queue", async ({ page, context, baseURL }) => {
  await signIn(context, baseURL!, "student2");
  await page.goto(`/flashcards/${materialId}`);
  await expect(page.getByText("Card 1 of 4")).toBeVisible();
  await expect(page.getByText("How well did you know this?")).toHaveCount(0);
  await page.getByTestId("card").click();
  await expect(page.getByText("How well did you know this?")).toBeVisible();
  await page.getByRole("button", { name: /^Good/ }).click();
  await expect(page.getByText("Card 2 of 4")).toBeVisible();
  await page.reload(); // per-student schedule persisted: only the 3 unreviewed cards are due
  await expect(page.getByText("Card 1 of 3")).toBeVisible();
});

test("quiz → unanswered warning → results with score and page links → counted on dashboard", async ({ page, context, baseURL }) => {
  await signIn(context, baseURL!, "student2");
  await page.goto(`/quiz/${materialId}`);
  await page.getByRole("radio", { name: /Short/ }).click();
  await page.getByRole("button", { name: "Start quiz" }).click();
  for (let i = 0; i < 4; i++) {
    await page.getByRole("radio", { name: /^Right/ }).click();
    await page.getByRole("button", { name: "Next question" }).click();
  }
  await expect(page.getByText("Question 5 of 5")).toBeVisible();
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByText(/1 unanswered question/)).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Submit", exact: true }).click();
  await page.waitForURL(/\/results\//);
  await expect(page.getByText("Saved to quiz history")).toBeVisible();
  await expect(page.getByTestId("pct")).toHaveText("80%");
  await expect(page.getByRole("link", { name: /Fixture topic · p\. 2/ })).toBeVisible();
  await expect(page.getByText(/Because \d\./).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Retake quiz" })).toBeVisible();

  await page.goto("/dashboard");
  const stat = page.locator("dt", { hasText: "Quizzes taken" }).locator("xpath=..");
  await expect(stat).not.toContainText(/^0/);
});

