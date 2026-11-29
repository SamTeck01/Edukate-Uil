import { expect, test } from "@playwright/test";
import { signIn } from "./auth";

test.use({ viewport: { width: 360, height: 800 } });

test("bottom nav pill moves immediately on tap, before the next page renders", async ({ page, context, baseURL }) => {
  await signIn(context, baseURL!);
  await page.goto("/dashboard");
  await page.waitForLoadState("networkidle");
  const nav = page.getByRole("navigation", { name: "Main" });
  const lib = nav.getByRole("link", { name: "Library" });
  const t0 = Date.now();
  await lib.click({ noWaitAfter: true });
  await expect(lib).toHaveAttribute("aria-current", "page", { timeout: 300 });
  expect(Date.now() - t0).toBeLessThan(300);
  await expect(page).toHaveURL(/\/library/);
});
