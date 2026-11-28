import { expect, test } from "@playwright/test";
import { setStudentState, signIn } from "./auth";

const SECTIONS = [
  { label: "Home", path: "/dashboard" },
  { label: "Library", path: "/library" },
  { label: "Ask Buhari", path: "/buhari" },
  { label: "My Learning", path: "/my-learning" },
  { label: "Profile", path: "/profile" },
];

test.beforeEach(async ({ context, baseURL }) => { await setStudentState({ onboarded: true }); await signIn(context, baseURL!); });

test.describe("mobile 360px", () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test("bottom nav reaches every section and marks the current one with a label", async ({ page }) => {
    await page.goto("/dashboard");
    const nav = page.getByRole("navigation", { name: "Main" });
    for (const s of SECTIONS) {
      await nav.getByRole("link", { name: s.label }).click();
      await expect(page).toHaveURL(new RegExp(s.path + "$"));
      const current = nav.locator('[aria-current="page"]');
      await expect(current).toHaveCount(1);
      await expect(current).toHaveText(s.label); // visible text, not colour only
    }
  });

  test("no horizontal overflow and tap targets ≥ 44px", async ({ page }) => {
    for (const s of SECTIONS) {
      await page.goto(s.path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, s.path).toBeLessThanOrEqual(0);
    }
    const boxes = await page.locator("nav[aria-label=Main] a, header a").evaluateAll((els) =>
      els.map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0).map((r) => Math.min(r.width, r.height)));
    expect(boxes.length).toBeGreaterThanOrEqual(7);
    for (const b of boxes) expect(b).toBeGreaterThanOrEqual(44);
  });
});

test.describe("desktop 1280px", () => {
  test.use({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false });

  test("sidebar replaces the bottom nav", async ({ page }) => {
    await page.goto("/library");
    const navs = page.getByRole("navigation", { name: "Main" });
    await expect(navs.filter({ visible: true })).toHaveCount(1);
    await expect(page.locator("aside nav")).toBeVisible();
    await expect(page.locator('aside [aria-current="page"]')).toHaveText("Library");
  });
});
