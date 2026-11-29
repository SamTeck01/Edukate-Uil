import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { BackHeader } from "@/features/profile/back-header";
import { FeedbackForm } from "@/features/feedback/feedback-form";

export const metadata = { title: "Feedback — edukate" };

export default async function FeedbackPage({ searchParams }: { searchParams: Promise<{ material?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/feedback");
  const { material } = await searchParams;
  const id = z.string().uuid().safeParse(material);
  const m = id.success ? (await supabase.from("materials").select("id, title").eq("id", id.data).maybeSingle()).data : null;
  const back = m ? `/materials/${m.id}` : "/settings";
  return (
    <>
      <BackHeader title={m ? "Report a problem" : "Send feedback"} back={back} />
      <p className="-mt-2 mb-4 text-sm text-text-2">Help us improve Edukate. Reports go to the team, not to other students.</p>
      <FeedbackForm material={m} back={back} />
    </>
  );
}
