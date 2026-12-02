import { expect, test } from "@playwright/test";
import { setStudentState, signIn, testUserClient } from "./auth";

const D = process.env.UX_SHOTS;

async function material() {
  const { sb } = await testUserClient("student2");
  const { data } = await sb.from("materials").select("id").eq("status", "approved").is("deleted_at", null).not("title", "like", "[E2E%").limit(1).maybeSingle();
  return data;
}

test.describe("desktop ≥1024px", () => {
  test.use({ viewport: { width: 1280, height: 860 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });

  test("material page shows the reader and Buhari side by side; dashboard is wider", async ({ page, context, baseURL }) => {
    const m = await material();
    test.skip(!m, "no approved material");
    await setStudentState({ onboarded: true }, "student2");
    await signIn(context, baseURL!, "student2");
    await page.goto(`/materials/${m!.id}`);
    await page.waitForLoadState("networkidle");
    const panel = page.getByRole("complementary", { name: "Buhari" });
    await expect(panel).toBeVisible();
    const side = await panel.boundingBox();
    const title = await page.getByRole("heading", { level: 1 }).first().boundingBox();
    expect(side!.x).toBeGreaterThan(title!.x + 400); // beside the reader, not below it
    expect(side!.y).toBeLessThan(400);
    if (D) await page.screenshot({ path: `${D}/20-desktop-material.png` });

    await page.goto("/dashboard");
    await page.waitForLoadState("networkidle");
    const w = await page.locator(".app-main").evaluate((el) => el.getBoundingClientRect().width);
    expect(w).toBeGreaterThan(900);
    if (D) await page.screenshot({ path: `${D}/21-desktop-dashboard.png` });
  });
});

test.describe("phone 360px", () => {
  test.use({ viewport: { width: 360, height: 780 } });

  test("Buhari panel stays hidden; bottom nav fits on every tab", async ({ page, context, baseURL }) => {
    await setStudentState({ onboarded: true }, "student2");
    await signIn(context, baseURL!, "student2");
    for (const url of ["/dashboard", "/library", "/buhari?pick=1", "/my-learning", "/profile"]) {
      await page.goto(url);
      await page.waitForLoadState("networkidle");
      const ul = page.getByRole("navigation", { name: "Main" }).locator("ul");
      const box = await ul.boundingBox();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(360);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    const m = await material();
    if (m) {
      await page.goto(`/materials/${m.id}`);
      await expect(page.getByRole("complementary", { name: "Buhari" })).toBeHidden();
    }
  });
});
