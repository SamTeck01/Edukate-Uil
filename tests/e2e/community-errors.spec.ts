import { expect, test, type Page } from "@playwright/test";
import { setStudentState, signIn } from "./auth";

test.use({ viewport: { width: 360, height: 800 } });
const go = async (page: Page, url: string) => { await page.goto(url); await page.waitForLoadState("networkidle"); };
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test.describe("S24 signed out", () => {
  test("404 explains and links home", async ({ page }) => {
    await go(page, "/definitely-not-a-page");
    await expect(page.getByRole("heading", { name: "We can’t find that page" })).toBeVisible();
    expect(await noOverflow(page)).toBe(true);
    await page.getByRole("link", { name: "Go home" }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});

test.describe("S21 + S24 signed in", () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await setStudentState({ onboarded: true });
    await signIn(context, baseURL!);
  });

  test("community page is honest when no link is configured, and never self-links", async ({ page }) => {
    test.skip(!!process.env.NEXT_PUBLIC_COMMUNITY_URL, "link configured");
    await go(page, "/community");
    await expect(page.getByRole("heading", { name: "Community link coming soon" })).toBeVisible();
    await expect(page.getByText("Two virtual learning sessions per month")).toBeVisible();
    await expect(page.getByRole("link", { name: /Join the community/ })).toHaveCount(0);
    expect(await page.locator("main a[href='/community']").count()).toBe(0);
    expect(await noOverflow(page)).toBe(true);
  });

  test("404 inside the app offers a way home", async ({ page }) => {
    await go(page, "/buhari/materials/not-a-real-id");
    await expect(page.getByRole("heading", { name: "We can’t find that page" })).toBeVisible();
    expect(await noOverflow(page)).toBe(true);
    await page.getByRole("link", { name: "Go home" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test("student at /admin sees the shared 403 and no admin data", async ({ page }) => {
    await go(page, "/admin");
    await expect(page.getByRole("heading", { name: "You don’t have access" })).toBeVisible();
    await expect(page.getByText("403", { exact: true })).toBeVisible();
    expect(await noOverflow(page)).toBe(true);
    await expect(page.getByRole("link", { name: "Go home" })).toHaveAttribute("href", "/dashboard");
  });
});
