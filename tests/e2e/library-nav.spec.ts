import { expect, test } from "@playwright/test";
import { signIn } from "./auth";

test.use({ viewport: { width: 360, height: 800 } });

test("library: search and filter navigations complete (no stuck skeleton)", async ({ page, context, baseURL }) => {
  await signIn(context, baseURL!);
  await page.goto("/library");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { name: "Library", exact: true, level: 1 })).toBeVisible();
  const box = page.getByRole("searchbox").or(page.getByPlaceholder(/search/i)).first();
  for (const q of ["chem", "physics", "zzqx-none"]) {
    await box.fill(q);
    await box.press("Enter");
    await expect(page).toHaveURL(new RegExp(`q=${q}`), { timeout: 8000 });
    await expect(page.getByText("Loading the library")).toHaveCount(0, { timeout: 8000 });
    await expect(page.getByRole("heading", { name: "Library", exact: true, level: 1 })).toBeVisible();
  }
  await page.goBack();
  await expect(page.getByText("Loading the library")).toHaveCount(0, { timeout: 8000 });
});
