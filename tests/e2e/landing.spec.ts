import { expect, test } from "@playwright/test";

test.describe("S01 landing", () => {
  test("hero explains the product and CTAs route correctly", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your materials. Your learning. Your progress.");
    await page.getByRole("link", { name: "Get Started", exact: true }).click();
    await expect(page).toHaveURL(/\/register$/);
    await page.goto("/");
    await page.getByRole("link", { name: "Explore Library" }).click();
    await expect(page).toHaveURL(/\/login\?next=%2Flibrary/); // signed out → asked to log in first
  });

  test("every link on the page resolves (no 404s)", async ({ page, request }) => {
    await page.goto("/");
    const hrefs = await page.locator("a[href]").evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")!))]);
    for (const href of hrefs) {
      if (href.startsWith("#")) {
        await expect(page.locator(href), href).toHaveCount(1);
      } else if (href.startsWith("/")) {
        const res = await request.get(href);
        expect(res.status(), href).toBeLessThan(400);
      }
    }
  });

  for (const width of [360, 768, 1280]) {
    test(`no horizontal overflow or broken images at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      const broken = await page.locator("img").evaluateAll((imgs) => imgs.filter((i) => !(i as HTMLImageElement).naturalWidth).length);
      expect(broken).toBe(0);
    });
  }

  test("footer has the required links", async ({ page }) => {
    await page.goto("/");
    const footer = page.getByRole("navigation", { name: "Footer" });
    for (const name of ["About", "Contact & feedback", "Privacy policy", "Terms of use", "Community"]) {
      await expect(footer.getByRole("link", { name })).toBeVisible();
    }
  });
});
