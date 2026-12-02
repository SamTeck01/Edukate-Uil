import { testUserClient } from "./auth";

/** The e2e suite runs against the live project: never leave "[E2E…]" materials where students can see them. */
export default async function globalTeardown() {
  try {
    const { sb } = await testUserClient("admin");
    const { data } = await sb.from("materials").select("id").like("title", "[E2E%");
    if (data?.length) await sb.from("materials").delete().in("id", data.map((m) => m.id));
  } catch (e) {
    console.warn("[e2e teardown] could not remove test materials:", e);
  }
}
