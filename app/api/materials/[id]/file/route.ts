import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { signedGetUrl } from "@/lib/storage/r2";

/**
 * GET /api/materials/:id/file[?download=1]
 * Permission comes from Supabase RLS (approved materials, own uploads, staff); download also needs download_allowed.
 * Responds with a redirect to a 10-minute signed R2 URL — the bucket itself is private.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const id = z.string().uuid().safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const { data: m } = await supabase.from("materials").select("file_path, file_name, download_allowed").eq("id", id.data).maybeSingle();
  if (!m) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const download = request.nextUrl.searchParams.get("download") === "1";
  if (download && !m.download_allowed) return NextResponse.json({ error: "Download is not allowed for this material" }, { status: 403 });

  const url = await signedGetUrl(m.file_path, download ? { downloadName: m.file_name } : {});
  return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "private, no-store" } });
}
