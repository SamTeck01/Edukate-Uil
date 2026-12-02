import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { createClient } from "@/lib/supabase/server";
import { BuhariPanel } from "@/features/buhari/buhari-panel";

export const metadata = { title: "Buhari — edukate" };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const id = z.string().uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/buhari/materials/${id.data}`);

  const { data: m } = await supabase.from("materials").select("id, title, courses(code)").eq("id", id.data).maybeSingle();
  if (!m) notFound();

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
      <BuhariPanel materialId={m.id} userId={user.id} tab={sp.tab === "ask" ? "ask" : "summary"} />
    </>
  );
}
