import { randomUUID } from "node:crypto";
import { AwsClient } from "aws4fetch";
import { expect, test } from "@playwright/test";
import { setStudentState, signIn, testUserClient } from "./auth";

test.use({ viewport: { width: 360, height: 800 } });
test.setTimeout(180_000);

const KEY = "e2e-buhari/fixture.pdf";
const TITLE = "[E2E-B] Newton notes";
const PAGES = [
  "Newton's second law states that the net force on an object equals its mass multiplied by its acceleration. Force is measured in newtons. A larger mass needs a larger force to accelerate at the same rate.",
  "Momentum is the product of mass and velocity. The law of conservation of momentum says the total momentum of an isolated system stays constant. Impulse equals the change in momentum of an object.",
];

/** Minimal text PDF: one page per string, each with real sentences. */
function textPdf(pages: string[]): Buffer {
  const objs: string[] = ["<< /Type /Catalog /Pages 2 0 R >>", `<< /Type /Pages /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(" ")}] /Count ${pages.length} >>`, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
  pages.forEach((p, i) => {
    const words = p.split(" "); const lines: string[] = []; let cur = "";
    for (const w of words) { if ((cur + w).length > 70) { lines.push(cur.trim()); cur = ""; } cur += `${w} `; }
    lines.push(cur.trim());
    const text = `BT /F1 12 Tf 14 TL 50 780 Td ${lines.map((l) => `(${l.replace(/[()\\]/g, "")}) Tj T*`).join(" ")} ET`;
    objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`, `<< /Length ${text.length} >>\nstream\n${text}\nendstream`);
  });
  let out = "%PDF-1.4\n"; const off: number[] = [];
  objs.forEach((o, i) => { off.push(Buffer.byteLength(out)); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = Buffer.byteLength(out);
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${off.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}
const r2 = () => {
  const { R2_ACCOUNT_ID: a, R2_ACCESS_KEY_ID: k, R2_SECRET_ACCESS_KEY: s, R2_BUCKET: b } = process.env;
  return { aws: new AwsClient({ accessKeyId: k!, secretAccessKey: s!, service: "s3", region: "auto" }), url: `https://${a}.r2.cloudflarestorage.com/${b}/${KEY}` };
};

test.describe("S13/S14 Buhari", () => {
  let id = "";
  test.beforeAll(async ({ browser, baseURL }) => {
    const { sb, userId } = await testUserClient("admin");
    await sb.from("materials").delete().like("title", "[E2E-B]%");
    const { data: course } = await sb.from("courses").select("id").limit(1).single();
    const { aws, url } = r2();
    const put = await aws.fetch(url, { method: "PUT", body: new Uint8Array(textPdf(PAGES)), headers: { "content-type": "application/pdf" } });
    expect(put.ok).toBe(true);
    const { data, error } = await sb.from("materials").insert({
      title: TITLE, course_id: course!.id, material_type: "lecture_note", status: "approved", uploader_id: userId, file_path: KEY, file_name: "fixture.pdf",
      file_size: 2000, file_hash: randomUUID().replace(/-/g, ""), mime_type: "application/pdf",
    }).select("id").single();
    expect(error).toBeNull();
    id = data!.id;
    const ctx = await browser.newContext();
    await signIn(ctx, baseURL!, "admin");
    const res = await ctx.request.post(`${baseURL}/api/admin/reindex`);
    expect(res.ok()).toBe(true);
    await ctx.close();
    const { data: m } = await sb.from("materials").select("ingest_status, ingest_error").eq("id", id).single();
    expect(`${m?.ingest_status} ${m?.ingest_error ?? ""}`).toBe("ready ");
  });
  test.afterAll(async () => {
    const { sb } = await testUserClient("admin");
    await sb.from("materials").delete().eq("id", id); // cascades chunks, summaries, chats
    const { aws, url } = r2();
    await aws.fetch(url, { method: "DELETE" });
  });
  test.beforeEach(async ({ context, baseURL }) => {
    await setStudentState({ onboarded: true });
    await signIn(context, baseURL!);
  });

  test("answers from the material with a page citation, refuses off-material questions", async ({ page }) => {
    await page.goto(`/buhari/materials/${id}?tab=ask`);
    await expect(page.getByTestId("buhari-material-title")).toHaveText(TITLE);
    await page.getByLabel("Ask about this material").fill("What does Newton's second law say?");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByTestId("cite").first()).toBeVisible({ timeout: 90_000 });
    await expect(page.getByTestId("answer").first()).toContainText(/force|mass|acceleration/i);

    await page.getByRole("button", { name: "New chat" }).click();
    await page.getByLabel("Ask about this material").fill("Who won the 2018 football World Cup?");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByTestId("answer").first()).toContainText("The material doesn't cover this.", { timeout: 90_000 });
    await expect(page.getByTestId("cite")).toHaveCount(0);
  });

  test("summary is generated once, then served from storage", async ({ page }) => {
    const { sb } = await testUserClient();
    await page.goto(`/buhari/materials/${id}?tab=summary`);
    await expect(page.getByTestId("summary")).toBeVisible({ timeout: 120_000 });
    const first = await sb.from("ai_summaries").select("id, created_at").eq("material_id", id).eq("kind", "summary");
    expect(first.data).toHaveLength(1);
    await page.reload();
    await expect(page.getByTestId("summary")).toBeVisible();
    const second = await sb.from("ai_summaries").select("id, created_at").eq("material_id", id).eq("kind", "summary");
    expect(second.data).toEqual(first.data);
  });
});
