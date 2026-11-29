import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { deleteObject, listObjects } from "@/lib/storage/r2";
import { selectOrphans } from "@/lib/storage/orphans";

export const dynamic = "force-dynamic";

/** Daily: delete R2 uploads/ objects older than 24h that no materials row references. */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const objects = await listObjects("uploads/");
    const old = selectOrphans(objects, new Set()); // age filter first, so rows are only queried for candidates
    if (!old.length) return NextResponse.json({ scanned: objects.length, deleted: 0 });
    const admin = createAdminClient();
    const referenced = new Set<string>();
    for (let i = 0; i < old.length; i += 100) {
      const { data, error } = await admin.from("materials").select("file_path").in("file_path", old.slice(i, i + 100));
      if (error) throw error;
      for (const r of data ?? []) referenced.add(r.file_path);
    }
    const orphans = selectOrphans(objects, referenced);
    for (const key of orphans) await deleteObject(key);
    return NextResponse.json({ scanned: objects.length, deleted: orphans.length });
  } catch (e) {
    console.error("cleanup-uploads failed", e);
    return NextResponse.json({ error: "Cleanup failed" }, { status: 500 });
  }
}
