import { expect, test, type Page } from "@playwright/test";
import { setStudentState, signIn } from "./auth";

// Needs the [E2E] library fixtures (27 approved materials). Skips cleanly if they're absent.
test.use({ viewport: { width: 360, height: 800 } });

const go = async (page: Page, url: string) => { await page.goto(url); await page.waitForLoadState("networkidle"); };
const count = async (page: Page) => Number((await page.getByText(/^\d+ results?$/).textContent())!.split(" ")[0]);

test.describe("S07 library", () => {
  test.beforeEach(async ({ context, baseURL, page }) => {
    await setStudentState({ onboarded: true });
    await signIn(context, baseURL!);
    await go(page, "/library?q=E2E");
    test.skip((await count(page)) < 27, "library fixtures not loaded");
  });

  test("search is case-insensitive, tolerant of spacing and small typos", async ({ page }) => {
    await go(page, "/library?q=kinematics");
    await expect(page.getByRole("link", { name: /Kinematics past questions/ })).toBeVisible();
    await go(page, "/library?q=KINEMATICS");
    await expect(page.getByRole("link", { name: /Kinematics past questions/ })).toBeVisible();
    await go(page, "/library?q=kinematcs"); // typo
    await expect(page.getByRole("link", { name: /Kinematics past questions/ })).toBeVisible();
    await go(page, "/library?q=phy101"); // course code without the space
    await expect(page.getByRole("link", { name: /Kinematics past questions/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /PHY 101 · General Physics I.*Course page/ })).toBeVisible();
    await go(page, "/library?q=general%20physics"); // course title
    await expect(page.getByRole("link", { name: /Kinematics past questions/ })).toBeVisible();
  });

  test("typing updates results; results identify the material", async ({ page }) => {
    await go(page, "/library");
    await page.getByLabel("Search the library").fill("limits");
    await expect(page).toHaveURL(/q=limits/);
    const row = page.getByRole("link", { name: /Limits and continuity slides/ });
    await expect(row).toBeVisible();
    for (const t of ["MAT 111", "Slides", "100L", "2025/2026", "Student upload", "40 found useful", "Added"]) await expect(row).toContainText(t);
  });

  test("combined filters via the sheet, chips remove filters, clear all", async ({ page }) => {
    await go(page, "/library?q=E2E");
    await page.getByRole("button", { name: /^Filters/ }).click();
    const sheet = page.getByRole("dialog", { name: "Filters" });
    await sheet.getByLabel("Department").selectOption({ label: "Chemistry" });
    await sheet.getByLabel("Material type").selectOption({ label: "Lecture note" });
    await sheet.getByLabel("Session").selectOption("2025/2026");
    await sheet.getByRole("button", { name: "Show results" }).click();
    await expect(sheet).toBeHidden();
    await expect.poll(() => count(page)).toBe(25);
    await expect(page.getByRole("button", { name: /Filters, 3 active/ })).toBeVisible();

    await page.getByRole("group", { name: "Active filters" }).getByRole("button", { name: /Chemistry/ }).click();
    await expect(page.getByRole("button", { name: /Filters, 2 active/ })).toBeVisible();
    await page.getByRole("button", { name: "Clear filters" }).click();
    await expect.poll(() => count(page)).toBe(27);
  });

  test("sorting: Most useful puts the highest count first", async ({ page }) => {
    await go(page, "/library?q=E2E");
    await page.getByRole("tab", { name: "Most useful" }).click();
    await expect(page).toHaveURL(/sort=useful/);
    await expect(page.locator("main ul > li a, ul > li a").filter({ hasText: "[E2E]" }).first()).toContainText("Kinematics");
    await page.getByRole("tab", { name: "Newest" }).click();
    await expect(page.locator("ul > li a").filter({ hasText: "[E2E]" }).first()).toContainText("Atomic structure part 1");
  });

  test("load more pages through many results", async ({ page }) => {
    await go(page, "/library?q=E2E");
    const items = page.locator("ul > li a").filter({ hasText: "[E2E]" });
    await expect(items).toHaveCount(20);
    await page.getByRole("link", { name: "Load more" }).click();
    await expect(items).toHaveCount(27);
    await expect(page.getByRole("link", { name: "Load more" })).toHaveCount(0);
  });

  test("helpful no-results state", async ({ page }) => {
    await go(page, "/library?q=zzqqxx-nothing");
    await expect(page.getByRole("heading", { name: "No materials match" })).toBeVisible();
    await page.getByRole("link", { name: "Clear search and filters" }).click();
    await expect(page).toHaveURL(/\/library$/);
  });

  test("returning from a material restores search and filters", async ({ page }) => {
    await go(page, "/library?q=E2E&type=slides&sort=useful");
    await page.getByRole("link", { name: /Limits and continuity/ }).click();
    await expect(page).toHaveURL(/\/materials\//);
    await page.goBack();
    await expect(page).toHaveURL(/q=E2E.*type=slides.*sort=useful|q=E2E&type=slides&sort=useful/);
    await expect(page.getByLabel("Search the library")).toHaveValue("E2E");
    await expect(page.getByRole("tab", { name: "Most useful" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("link", { name: /Limits and continuity/ })).toBeVisible();
  });

  test("no horizontal overflow at 360px and desktop", async ({ page }) => {
    await go(page, "/library?q=E2E");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await page.setViewportSize({ width: 1280, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
});
