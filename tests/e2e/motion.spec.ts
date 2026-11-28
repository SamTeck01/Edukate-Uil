import { expect, test } from "@playwright/test";

test.describe("Motion (docs/MOTION.md)", () => {
  test("tokens are defined", async ({ page }) => {
    await page.goto("/");
    const t = await page.evaluate(() => {
      const cs = getComputedStyle(document.documentElement);
      return ["--dur-instant", "--dur-fast", "--dur-base", "--dur-slow", "--dur-focal", "--ease-out", "--ease-in", "--ease-inout", "--stagger"].map((k) => cs.getPropertyValue(k).trim());
    });
    // The build minifies CSS (100ms → .1s, 0.16 → .16), so compare normalised values.
    const norm = (v: string) => v.replace(/\s+/g, "").replace(/(^|[(,])0\./g, "$1.").replace(/^(\d*\.?\d+)s$/, (_, n) => `${Math.round(parseFloat(n) * 1000)}ms`);
    expect(t.map(norm)).toEqual(["100ms", "180ms", "260ms", "420ms", "700ms", "cubic-bezier(.16,1,.3,1)", "cubic-bezier(.7,0,.84,0)", "cubic-bezier(.65,0,.35,1)", "40ms"]);
  });

  test("buttons and links give press feedback within 100 ms", async ({ page }) => {
    await page.goto("/login");
    const btn = page.getByRole("button", { name: "Log in" });
    const box = (await btn.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(100);
    const transform = await btn.evaluate((el) => getComputedStyle(el).transform);
    await page.mouse.up();
    expect(transform).not.toBe("none"); // scaled while pressed
  });

  test("hero animates normally, but reduced motion drops movement", async ({ browser }) => {
    const normal = await browser.newPage();
    await normal.goto("/");
    expect(await normal.locator("h1 .hero-in").first().evaluate((el) => getComputedStyle(el).animationName)).toBe("rise");
    await normal.close();

    const ctx = await browser.newContext({ reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto("/");
    expect(await page.locator("h1 .hero-in").first().evaluate((el) => getComputedStyle(el).animationName)).toBe("fade");
    const btn = page.getByRole("link", { name: "Get Started", exact: true });
    const box = (await btn.boundingBox())!;
    await page.mouse.move(box.x + 5, box.y + 5);
    await page.mouse.down();
    expect(await btn.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
    await page.mouse.up();
    await ctx.close();
  });
});
