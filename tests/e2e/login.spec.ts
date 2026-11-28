import { expect, test } from "@playwright/test";
import { setStudentState } from "./auth";

test.use({ viewport: { width: 360, height: 800 } });
test.beforeEach(async () => { await setStudentState({ onboarded: true }); });

test.describe("S03 login", () => {
  test("wrong password shows a generic error and keeps the email", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email address").fill(process.env.E2E_EMAIL!);
    await page.getByLabel("Password", { exact: true }).fill("not-the-password1");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "incorrect" })).toHaveText("Email or password is incorrect.");
    await expect(page.getByLabel("Email address")).toHaveValue(process.env.E2E_EMAIL!);
  });

  test("unknown email gets the same message (no account enumeration)", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email address").fill("nobody-here@gmail.com");
    await page.getByLabel("Password", { exact: true }).fill("whatever123");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "incorrect" })).toHaveText("Email or password is incorrect.");
  });

  test("empty fields are caught before submitting", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByText("Enter your email address")).toBeVisible();
    await expect(page.getByText("Enter your password")).toBeVisible();
  });

  test("password hidden by default, can be shown", async ({ page }) => {
    await page.goto("/login");
    const pw = page.getByLabel("Password", { exact: true });
    await expect(pw).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(pw).toHaveAttribute("type", "text");
  });

  test("valid login respects ?next= and the session persists", async ({ page }) => {
    await page.goto("/library");
    await expect(page).toHaveURL(/\/login\?next=%2Flibrary/);
    await page.getByLabel("Email address").fill(process.env.E2E_EMAIL!);
    await page.getByLabel("Password", { exact: true }).fill(process.env.E2E_PASSWORD!);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/library$/);
    await page.goto("/my-learning");
    await expect(page).toHaveURL(/\/my-learning$/); // not asked to log in again
    await page.goto("/login");
    await expect(page).toHaveURL(/\/dashboard$/); // already signed in
  });

  test("external ?next= is ignored", async ({ page }) => {
    await page.goto("/login?next=//evil.example");
    await page.getByLabel("Email address").fill(process.env.E2E_EMAIL!);
    await page.getByLabel("Password", { exact: true }).fill(process.env.E2E_PASSWORD!);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/localhost:3000\/dashboard$/);
  });

  test("links to recovery and registration", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "Forgot password?" }).click();
    await expect(page).toHaveURL(/\/forgot-password$/);
    await page.goto("/login");
    await page.getByRole("link", { name: "Create an account" }).click();
    await expect(page).toHaveURL(/\/register$/);
  });

  test("desktop layout works", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/login");
    await expect(page.getByRole("button", { name: "Log in" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
});
