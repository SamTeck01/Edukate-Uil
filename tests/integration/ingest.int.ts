import { createHash, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, expect, it } from "vitest";
import { ingestMaterial } from "@/lib/ai/ingest";
import { embed } from "@/lib/ai/provider";
import { deleteObject, putObject } from "@/lib/storage/r2";
import type { Database } from "@/lib/supabase/types";
import { makePdf } from "../e2e/make-pdf";

const supabase = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
const key = `e2e-ingest/${randomUUID()}.pdf`;
let materialId = "";

beforeAll(async () => {
  const { error: authErr } = await supabase.auth.signInWithPassword({ email: process.env.E2E_ADMIN_EMAIL!, password: process.env.E2E_ADMIN_PASSWORD! });
  expect(authErr).toBeNull();
  const pdf = makePdf(3);
  await putObject(key, new Uint8Array(pdf), "application/pdf");
  const { data: course } = await supabase.from("courses").select("id").limit(1).single();
  const { data: user } = await supabase.auth.getUser();
  const { data, error } = await supabase.from("materials").insert({
    title: "[E2E-I] ingest test", course_id: course!.id, material_type: "lecture_note", file_path: key, file_name: "ingest.pdf", file_size: pdf.length,
    mime_type: "application/pdf", file_hash: createHash("sha256").update(key).digest("hex"), page_count: 3, uploader_id: user.user!.id, status: "approved",
  }).select("id").single();
  expect(error).toBeNull();
  materialId = data!.id;
});

afterAll(async () => {
  if (materialId) await supabase.from("materials").delete().eq("id", materialId); // chunks cascade
  await deleteObject(key).catch(() => undefined);
});

it("ingests a PDF and retrieves the right page for a query", async () => {
  const r = await ingestMaterial(supabase, materialId);
  expect(r.message ?? "").toBe("");
  expect(r).toMatchObject({ status: "ready" });
  const { data: chunks } = await supabase.from("material_chunks").select("page").eq("material_id", materialId);
  expect([...new Set(chunks!.map((c) => c.page))].sort()).toEqual([1, 2, 3]);
  const { data: m } = await supabase.from("materials").select("ingest_status").eq("id", materialId).single();
  expect(m!.ingest_status).toBe("ready");
  const [q] = await embed(["Page 2"], "query");
  expect(q).toHaveLength(2048);
  const { data: hits, error } = await supabase.rpc("match_chunks", { p_material: materialId, p_query: JSON.stringify(q), p_k: 1 });
  expect(error).toBeNull();
  expect(hits![0].page).toBe(2);
});
