import { NextResponse } from "next/server";
import { reindexPending } from "@/features/admin/reindex-actions";

export const maxDuration = 300;

/** Admin-only backfill (no CLI: tsx isn't a dependency). POST while signed in as admin; repeat until done = 0. */
export async function POST() {
  const r = await reindexPending();
  return NextResponse.json(r, { status: r.ok ? 200 : 403 });
}
