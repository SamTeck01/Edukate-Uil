import { createHash, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import type { Database } from "../../lib/supabase/types";
import { signIn, testUserClient } from "./auth";

// Fixture: an approved "[E2E-H]" material in a course student2 selects, with a quiz attempt (wrong answers), a due card and progress.
const admin = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
let materialId = "", courseId = "", courseCode = "", addedCourse = false, userId = "";
let sb: Awaited<ReturnType<typeof testUserClient>>["sb"];

test.beforeAll(async () => {
  const { error: authErr } = await admin.auth.signInWithPassword({ email: process.env.E2E_ADMIN_EMAIL!, password: process.env.E2E_ADMIN_PASSWORD! });
  if (authErr) throw authErr;
  const { data: u } = await admin.auth.getUser();
  ({ sb, userId } = await testUserClient("student2"));
  const { data: course } = await admin.from("courses").select("id, code").limit(1).single();
  courseId = course!.id; courseCode = course!.code;
  const { data: mine } = await sb.from("student_courses").select("course_id").eq("course_id", courseId);
  if (!mine?.length) { expect((await sb.from("student_courses").insert({ student_id: userId, course_id: courseId })).error).toBeNull(); addedCourse = true; }

  const key = `e2e-ml/${randomUUID()}.pdf`;
  const { data: m, error } = await admin.from("materials").insert({
    title: "[E2E-H] my learning", course_id: courseId, material_type: "lecture_note", file_path: key, file_name: "h.pdf", file_size: 10,
    mime_type: "application/pdf", file_hash: createHash("sha256").update(key).digest("hex"), page_count: 3, uploader_id: u.user!.id, status: "approved",
  }).select("id").single();
  if (error) throw error;
  materialId = m!.id;
  await admin.rpc("set_ingest_status", { p_material: materialId, p_status: "ready" });
  const cards = Array.from({ length: 2 }, (_, i) => ({ front: `Front ${i}`, back: `Back ${i}`, page: 1 }));
  const qs = Array.from({ length: 3 }, (_, i) => ({ question: `ML question ${i}?`, options: [`W${i}`, `Right${i}`, `X${i}`, `Y${i}`], correct_index: 1, explanation: `Because ${i}.`, topic: "Carbocation stability", page: 2 }));
  expect((await admin.rpc("save_flashcards", { p_material: materialId, p_cards: cards })).error).toBeNull();
  expect((await admin.rpc("save_quiz_questions", { p_material: materialId, p_questions: qs })).error).toBeNull();

  // student2's own data (RLS): in-progress material, all-wrong quiz attempt, one due card.
  expect((await sb.from("material_progress").upsert({ student_id: userId, material_id: materialId, status: "in_progress", last_page: 2 })).error).toBeNull();
  const { data: qrows } = await sb.from("quiz_questions").select("id").eq("material_id", materialId);
  const sub = await sb.rpc("submit_quiz", { p_material: materialId, p_mode: "short", p_answers: qrows!.map((q) => ({ questionId: q.id, chosen: 0 })) });
  expect(sub.error).toBeNull();
  await sb.from("activity_events").insert({ student_id: userId, type: "quiz_submitted", ref_id: materialId, meta: { attempt_id: sub.data, total: 3, correct: 0, score_pct: 0 } });
  const { data: cs } = await sb.from("flashcards").select("id").eq("material_id", materialId);
  expect((await sb.from("flashcard_reviews").upsert({ card_id: cs![0].id, student_id: userId, ease: 2.5, interval_days: 1, reps: 1, due_at: new Date(Date.now() - 3600_000).toISOString(), last_rating: "again" })).error).toBeNull();
});

test.afterAll(async () => {
  if (materialId) await admin.from("materials").delete().eq("id", materialId); // cards, questions, reviews, attempts, progress cascade
  await sb.from("activity_events").delete().eq("ref_id", materialId); // no delete policy: harmless no-op, rows are own + inert
  if (addedCourse) await sb.from("student_courses").delete().eq("course_id", courseId);
});

test("stats, course progress and revision list reflect real data", async ({ page, context, baseURL }) => {
  await signIn(context, baseURL!, "student2");
  await page.goto("/my-learning");
  await page.waitForLoadState("networkidle");

  const { data: prog } = await sb.from("material_progress").select("status");
  const { data: atts } = await sb.from("quiz_attempts").select("score_pct");
  const { data: due } = await sb.from("flashcard_reviews").select("card_id").lte("due_at", new Date().toISOString());
  const completed = prog!.filter((p) => p.status === "completed").length;
  const avg = Math.round(atts!.reduce((n, a) => n + a.score_pct, 0) / atts!.length);
  const stat = (id: string) => page.locator(`[data-stat="${id}"] p`).first();
  await expect(stat("completed")).toHaveText(String(completed));
  await expect(stat("in-progress")).toHaveText(String(prog!.length - completed));
  await expect(stat("quizzes")).toHaveText(String(atts!.length));
  await expect(stat("due")).toHaveText(String(due!.length));
  await expect(stat("average")).toHaveText(`${avg}%`);

  const { count: total } = await sb.from("materials").select("id", { count: "exact", head: true }).eq("course_id", courseId).eq("status", "approved");
  const row = page.locator(`[data-course="${courseCode}"]`);
  const { data: doneHere } = await sb.from("material_progress").select("material_id, materials!inner(course_id)").eq("status", "completed").eq("materials.course_id", courseId);
  await expect(row.locator("[data-count]")).toHaveText(`${doneHere!.length}/${total}`);
  await expect(row.locator("[data-pct]")).toHaveAttribute("data-pct", /^\d+$/);

  const rev = page.getByTestId("revision");
  await expect(rev.getByText("3 missed questions")).toBeVisible();
  await expect(rev.getByText(/Carbocation stability/)).toBeVisible();
  await expect(rev.getByText(/flashcard.* due/).first()).toBeVisible();
  await expect(rev.getByRole("link", { name: /\[E2E-H\] my learning.*Continue/ })).toBeVisible();
  await expect(rev.getByRole("link", { name: /1 flashcard due/ })).toHaveAttribute("href", `/flashcards/${materialId}`);
  await expect(rev.getByRole("link", { name: /3 missed/ })).toHaveAttribute("href", new RegExp(`/quiz/${materialId}/results/`));
});

test("completing a material adds a feed entry; only own events are shown", async ({ page, context, baseURL }) => {
  await signIn(context, baseURL!, "student2");
  await page.goto(`/materials/${materialId}`);
  await page.getByRole("button", { name: "Mark as completed" }).click();
  await expect(page.getByText("Marked as completed")).toBeVisible();

  // Another account's event must never show up.
  const other = await testUserClient("student");
  const marker = randomUUID();
  await other.sb.from("activity_events").insert({ student_id: other.userId, type: "upload_submitted", ref_id: null, meta: { marker } });

  await page.goto("/my-learning");
  await page.waitForLoadState("networkidle");
  const feed = page.getByTestId("activity");
  await expect(feed.locator('[data-event="material_completed"]').first()).toContainText("[E2E-H] my learning");
  await expect(feed.locator('[data-event="quiz_submitted"]').first()).toContainText("Scored 0/3");
  await expect(feed.locator('[data-event="material_completed"]').first().getByRole("link")).toHaveAttribute("href", `/materials/${materialId}`);

  const { data: mineEvents } = await sb.from("activity_events").select("student_id");
  expect(mineEvents!.every((e) => e.student_id === userId)).toBe(true);
  const { data: leak } = await sb.from("activity_events").select("id").eq("student_id", other.userId);
  expect(leak).toEqual([]);
});
