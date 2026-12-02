import { ReviewWorkspace, type QueueItem } from "@/features/admin/review-workspace";
import { getStaff } from "@/lib/supabase/staff";

export const maxDuration = 300; // scanned PDFs are read with OCR in the background after this response
export const dynamic = "force-dynamic";

export default async function ReviewPage() {
  const { supabase, profile } = await getStaff();
  if (!profile) return null; // the layout already rendered the 403
  const [queue, courses] = await Promise.all([
    supabase.rpc("review_queue"),
    supabase.from("courses").select("id, code, title").order("code"),
  ]);
  const err = queue.error || courses.error;
  const rows = queue.data ?? [];
  const { data: meta } = rows.length
    ? await supabase.from("materials").select("id, course_id, material_type, academic_session, file_name, file_size, page_count").in("id", rows.map((r) => r.id))
    : { data: [] };
  const byId = new Map((meta ?? []).map((m) => [m.id, m]));
  const items: QueueItem[] = rows.flatMap((r) => {
    const m = byId.get(r.id);
    return m ? [{
      id: r.id, title: r.title, courseCode: r.course_code, uploader: (r.uploader_name ?? "Unknown").split(/\s+/)[0] || "Unknown",
      createdAt: r.updated_at, resubmitted: r.resubmitted, dupCount: r.dup_count, dupBest: r.dup_best,
      courseId: m.course_id, type: m.material_type, session: m.academic_session ?? "", fileName: m.file_name, fileSize: m.file_size, pages: m.page_count,
    }] : [];
  });
  return <ReviewWorkspace items={items} courses={courses.data ?? []} loadError={err ? "We couldn’t load the review queue. Check your connection and try again." : null} />;
}
