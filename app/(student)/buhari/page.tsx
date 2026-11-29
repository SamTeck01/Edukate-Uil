import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getBuhariHome } from "@/features/buhari/home-queries";
import { BuhariHome } from "@/features/buhari/home";

export const metadata = { title: "Ask Buhari — edukate" };

// Buhari home (S12). /buhari?material=…&mode=… forwards to the material's Buhari screen.
export default async function Page({ searchParams }: { searchParams: Promise<{ material?: string; mode?: string }> }) {
  const sp = await searchParams;
  const id = z.string().uuid().safeParse(sp.material);
  if (id.success) {
    if (sp.mode === "summary" || sp.mode === "ask") redirect(`/buhari/materials/${id.data}?tab=${sp.mode}`);
    if (sp.mode === "flashcards") redirect(`/flashcards/${id.data}`);
    if (sp.mode === "quiz") redirect(`/quiz/${id.data}`);
    redirect(`/materials/${id.data}`);
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { recent, chats } = await getBuhariHome(user.id);
  return <BuhariHome recent={recent} chats={chats} />;
}
