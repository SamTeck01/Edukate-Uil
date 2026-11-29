import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft01Icon, CloudUploadIcon, Upload04Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { EmptyState } from "@/components/ui/empty-state";
import { createClient } from "@/lib/supabase/server";
import { UploadList, type Upload } from "@/features/my-uploads/upload-list";

export const metadata = { title: "My uploads — edukate" };

export default async function MyUploadsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/my-uploads");
  // Explicitly the student's own rows (RLS would also let staff see more).
  const { data, error } = await supabase.from("materials")
    .select("id, title, material_type, status, created_at, updated_at, review_feedback, useful_count, courses(code)")
    .eq("uploader_id", user.id).order("updated_at", { ascending: false });
  if (error) throw new Error("Could not load your uploads");
  const order = { needs_correction: 0, pending: 1, approved: 2, rejected: 3 } as const;
  const uploads: Upload[] = data
    .map((m) => ({ id: m.id, title: m.title, code: m.courses?.code ?? "", type: m.material_type, status: m.status, createdAt: m.created_at, updatedAt: m.updated_at, feedback: m.review_feedback, useful: m.useful_count }))
    .sort((a, b) => order[a.status] - order[b.status]);

  return (
    <>
      <div className="flex items-center justify-between">
        <Link href="/profile" aria-label="Back to profile" className="flex size-11 items-center justify-center rounded-full bg-white shadow-card"><Icon icon={ArrowLeft01Icon} /></Link>
        <Link href="/upload" className="flex h-11 items-center gap-1.5 rounded-full bg-white pl-2 pr-3.5 text-sm font-semibold shadow-card">
          <span className="flex size-7 items-center justify-center rounded-full bg-lime"><Icon icon={Upload04Icon} size={15} /></span>New upload
        </Link>
      </div>
      <h1 className="mt-4 text-[34px] font-medium tracking-[-0.035em]">My uploads</h1>
      <p className="mt-1 text-sm text-text-2">Only you can see uploads until they’re approved.</p>
      {uploads.length === 0 ? (
        <div className="mt-4"><EmptyState icon={CloudUploadIcon} title="No uploads yet" description="Share lecture notes, slides or past questions with your coursemates. Uploads are reviewed before they go live." action={{ label: "Upload a material", href: "/upload" }} /></div>
      ) : (
        <UploadList uploads={uploads} saved={(await searchParams).saved === "1"} />
      )}
    </>
  );
}
