import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { createClient } from "@/lib/supabase/server";
import { BuhariMaterial } from "@/features/buhari/buhari-material";

export const metadata = { title: "Buhari — edukate" };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const id = z.string().uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/buhari/materials/${id.data}`);

  const { data: m } = await supabase.from("materials").select("id, title, ingest_status, ingest_error, courses(code)").eq("id", id.data).maybeSingle();
  if (!m) notFound();

  const [profile, sums, session] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
    supabase.from("ai_summaries").select("kind, content").eq("material_id", m.id),
    supabase.from("chat_sessions").select("id, mode").eq("student_id", user.id).eq("material_id", m.id).order("updated_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const msgs = session.data
    ? (await supabase.from("chat_messages").select("id, role, content, citations").eq("session_id", session.data.id).order("created_at")).data ?? []
    : [];
  const since = new Date(Date.now() - 24 * 3600_000).toISOString();
  const { count } = await supabase.from("chat_messages").select("id", { count: "exact", head: true }).eq("student_id", user.id).eq("role", "user").gte("created_at", since);
  const stored: Partial<Record<"summary" | "simple", string>> = Object.fromEntries((sums.data ?? []).map((s) => [s.kind, s.content]));
  const sp = await searchParams;

  return (
    <>
      <div className="flex items-center gap-2.5">
        <Link href={`/materials/${m.id}`} aria-label="Back to the material" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white shadow-card"><Icon icon={ArrowLeft01Icon} /></Link>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-text-2">Answering from · {m.courses?.code}</p>
          <h1 className="truncate text-base font-semibold" data-testid="buhari-material-title">{m.title}</h1>
        </div>
        <Link href="/buhari?pick=1" className="flex h-11 items-center rounded-full bg-white px-4 text-sm font-semibold shadow-card">Change</Link>
      </div>
      <BuhariMaterial
        materialId={m.id} title={m.title} ingest={m.ingest_status} ingestError={m.ingest_error}
        isStaff={profile.data?.role === "admin" || profile.data?.role === "moderator"}
        stored={stored} initialTab={sp.tab === "ask" ? "ask" : "summary"}
        initialSession={session.data ? { id: session.data.id, mode: session.data.mode, messages: msgs } : null}
        used={count ?? 0}
      />
    </>
  );
}
