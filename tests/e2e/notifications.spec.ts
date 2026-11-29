import { expect, test, type Page } from "@playwright/test";
import { signIn, testUserClient } from "./auth";

test.use({ viewport: { width: 360, height: 800 } });
test.describe.configure({ mode: "serial" });
const go = async (page: Page, url: string) => { await page.goto(url); await page.waitForLoadState("networkidle"); };

// Students cannot insert notifications, so fixtures are created with SQL (titles tagged [E2E-N]):
// for the E2E student: today unread (-> /my-uploads), earlier unread (-> /library), earlier read of an unknown type;
// for student2: one row that must never appear. Remove afterwards: delete from notifications where title like '[E2E-N]%'.
async function hasFixtures() {
  const { sb } = await testUserClient("student");
  const { data } = await sb.from("notifications").select("read_at").eq("title", "[E2E-N] Today unread");
  return !!data?.length;
}
const isList = (r: import("@playwright/test").Route) => r.request().method() === "GET" && !(r.request().headers()["prefer"] ?? "").includes("count");

test.describe("S20 notifications", () => {
  test.beforeEach(async ({ context, baseURL }, info) => {
    if (info.title !== "empty and error states" && !(await hasFixtures())) info.skip(true, "[E2E-N] fixtures not seeded");
    await signIn(context, baseURL!, "student");
  });

  test("empty and error states", async ({ page }) => {
    await page.route("**/rest/v1/notifications*", (r) => (isList(r) ? r.fulfill({ json: [] }) : r.continue()));
    await go(page, "/notifications");
    await expect(page.getByRole("heading", { name: "You're all caught up" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Browse the library" })).toBeVisible();
    await page.unroute("**/rest/v1/notifications*");
    await page.route("**/rest/v1/notifications*", (r) => (isList(r) ? r.fulfill({ status: 500, json: { message: "boom" } }) : r.continue()));
    await go(page, "/notifications");
    await expect(page.getByText("We couldn't load your notifications")).toBeVisible();
    await page.unroute("**/rest/v1/notifications*");
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByText("We couldn't load your notifications")).toHaveCount(0);
  });

  test("shows only own rows, grouped, with unread dot on the bell", async ({ page }) => {
    await go(page, "/notifications");
    await expect(page.getByRole("region", { name: "Today" })).toContainText("[E2E-N] Today unread");
    await expect(page.getByRole("region", { name: "Earlier" })).toContainText("[E2E-N] Earlier unread");
    await expect(page.getByText("[E2E-N] Someone else's")).toHaveCount(0);
    await expect(page.getByTestId("bell-dot").first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Notifications, \d+ unread/ })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test("tapping marks read, saves it and opens the link", async ({ page }) => {
    await go(page, "/notifications");
    await page.getByRole("button", { name: /\[E2E-N\] Today unread/ }).click();
    await expect(page).toHaveURL(/\/my-uploads/);
    const { sb } = await testUserClient("student");
    const { data } = await sb.from("notifications").select("read_at").eq("title", "[E2E-N] Today unread").single();
    expect(data?.read_at).not.toBeNull();
  });

  test("mark all as read clears the dot", async ({ page }) => {
    await go(page, "/notifications");
    await page.getByRole("button", { name: "Mark all as read" }).click();
    await expect(page.getByText("All read")).toBeVisible();
    await expect(page.getByTestId("bell-dot")).toHaveCount(0);
    await go(page, "/notifications");
    await expect(page.getByText("All read")).toBeVisible();
  });
});
