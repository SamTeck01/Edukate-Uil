import { expect, test } from "@playwright/test";
import { signIn } from "./auth";
import { testUserClient } from "./auth";

// Fixture: approved "[E2E-G] buhari history" material + progress row for "student" (seeded via SQL).
test.use({ viewport: { width: 360, height: 800 } });

test("S12 Buhari home: continue-with, search, tools enable on pick", async ({ page, context, baseURL }) => {
  await signIn(context, baseURL!);
  await page.goto("/buhari");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { name: /studying/ })).toBeVisible();
  await expect(page.getByText(/not a general chatbot/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Quiz" })).toBeDisabled();
  await expect(page.getByRole("heading", { name: "Continue with" })).toBeVisible();

  await page.getByPlaceholder(/Search any approved/).fill("E2E-G");
  await page.getByRole("list", { name: "Search results" }).getByRole("button", { name: /E2E-G/ }).click();
  await expect(page.getByText("Buhari will use")).toBeVisible();
  await expect(page.getByRole("link", { name: "Quiz" })).toHaveAttribute("href", /^\/quiz\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("link", { name: "Ask", exact: true })).toHaveAttribute("href", /tab=ask/);
  await expect(page.getByRole("link", { name: "Flashcards" })).toHaveAttribute("href", /^\/flashcards\//);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.getByPlaceholder(/Search any approved/).fill("zzzqqq-nothing");
  await expect(page.getByText(/No approved material matches/)).toBeVisible();
});

test("legacy ?material=&mode= redirect still works", async ({ page, context, baseURL }) => {
  await signIn(context, baseURL!);
  await page.goto("/buhari");
  await page.waitForLoadState("networkidle");
  await page.getByPlaceholder(/Search any approved/).fill("E2E-G");
  await page.getByRole("list", { name: "Search results" }).getByRole("button").first().click();
  const href = await page.getByRole("link", { name: "Quiz" }).getAttribute("href");
  const id = href!.split("/").pop();
  await page.goto(`/buhari?material=${id}&mode=quiz`);
  await expect(page).toHaveURL(new RegExp(`/quiz/${id}`));
});

test.beforeEach(async () => {
  const { sb } = await testUserClient("admin");
  const { count } = await sb.from("materials").select("id", { count: "exact", head: true }).like("title", "[E2E-G]%");
  test.skip(!count, "[E2E-G] fixture not loaded");
});
