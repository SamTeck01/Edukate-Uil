import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 360, height: 800 } });

async function fill(page: import("@playwright/test").Page, o: Partial<Record<string, string>> = {}) {
  const v = { name: "Test Student", email: "someone@gmail.com", pw: "studyhard26", confirm: "studyhard26", ...o };
  await page.getByLabel("Full name").fill(v.name);
  await page.getByLabel("Email address").fill(v.email);
  await page.getByLabel("Password", { exact: true }).fill(v.pw);
  await page.getByLabel("Confirm password").fill(v.confirm);
  await page.getByLabel("Department").selectOption({ index: 1 });
  await page.getByLabel("Level").selectOption("300");
}

test.describe("S02 registration", () => {
  test.beforeEach(async ({ page }) => { await page.goto("/register"); });

  test("incomplete form cannot be submitted and errors are shown", async ({ page }) => {
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/register$/);
    await expect(page.getByText("Enter your full name")).toBeVisible();
    await expect(page.getByText("Choose your department")).toBeVisible();
    await expect(page.getByText(/agree to the terms/)).toBeVisible();
    await expect(page.getByLabel("Full name")).toBeFocused();
  });

  test("invalid email and password mismatch are clearly identified", async ({ page }) => {
    await fill(page, { email: "amina@gmail", confirm: "studyhard27" });
    await page.getByLabel(/I agree/).check();
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText(/full email address/)).toBeVisible();
    await expect(page.getByText("Passwords don’t match")).toBeVisible();
    await expect(page.getByLabel("Email address")).toHaveAttribute("aria-invalid", "true");
  });

  test("passwords are hidden by default and can be shown", async ({ page }) => {
    const pw = page.getByLabel("Password", { exact: true });
    await expect(pw).toHaveAttribute("type", "password");
    await expect(page.getByLabel("Confirm password")).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show password" }).first().click();
    await expect(pw).toHaveAttribute("type", "text");
  });

  test("password rules update as you type", async ({ page }) => {
    const rules = page.getByRole("list", { name: "Password requirements" });
    await expect(rules).toContainText("A number — not met yet");
    await page.getByLabel("Password", { exact: true }).fill("abc1");
    await expect(rules).toContainText("A number — met");
    await expect(rules).toContainText("8+ characters — not met yet");
  });

  test("duplicate email is handled, button locks while submitting", async ({ page }) => {
    await fill(page, { email: process.env.E2E_EMAIL! });
    await page.getByLabel(/I agree/).check();
    const btn = page.getByRole("button", { name: /Create account|Creating/ });
    await btn.click();
    await expect(btn).toBeDisabled(); // repeated submissions prevented
    await expect(page.getByText(/already exists/)).toBeVisible({ timeout: 15_000 });
    await expect(btn).toBeEnabled();
    await expect(page.getByLabel("Full name")).toHaveValue("Test Student"); // input kept
  });

  test("no horizontal overflow at 360px", async ({ page }) => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
});
