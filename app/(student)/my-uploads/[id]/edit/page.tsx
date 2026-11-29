import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { BackHeader } from "@/features/profile/back-header";
import { EditUploadForm } from "@/features/my-uploads/edit-form";

export const metadata = { title: "Edit upload — edukate" };

export default async function EditUploadPage({ params }: { params: Promise<{ id: string }> }) {
  const id = z.string().uuid().safeParse((await params).id);
  if (!id.success) notFound();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/my-uploads");
  const [{ data: m }, { data: courses }] = await Promise.all([
    supabase.from("materials").select("id, title, course_id, material_type, academic_session, description, download_allowed, status, review_feedback").eq("id", id.data).eq("uploader_id", user.id).maybeSingle(),
    supabase.from("courses").select("id, code, title").order("code"),
  ]);
  if (!m || !courses) notFound();
  return (
    <>
      <BackHeader title="Edit upload" back="/my-uploads" />
      {m.status === "pending" || m.status === "needs_correction" ? (
        <EditUploadForm courses={courses} m={{ id: m.id, title: m.title, courseId: m.course_id, type: m.material_type, session: m.academic_session, description: m.description, downloadAllowed: m.download_allowed, status: m.status, feedback: m.review_feedback }} />
      ) : (
        <p className="rounded-[22px] bg-white p-5 shadow-card">This upload has been {m.status} and can’t be edited. <Link href="/my-uploads" className="font-semibold underline">Back to My uploads</Link></p>
      )}
    </>
  );
}
