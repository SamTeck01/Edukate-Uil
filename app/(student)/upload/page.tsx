import { createClient } from "@/lib/supabase/server";
import { UploadWizard } from "@/features/upload/upload-wizard";

export const maxDuration = 300; // scanned PDFs are read with OCR in the background after this response
export const metadata = { title: "Upload — edukate" };

export default async function UploadPage({ searchParams }: { searchParams: Promise<{ course?: string }> }) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("courses").select("id, code, title, level, semester, departments(name)").is("archived_at", null).order("code");
  if (error) throw new Error("Could not load courses");
  const courses = data.map((c) => ({ id: c.id, code: c.code, title: c.title, level: c.level, semester: c.semester, department: c.departments?.name ?? null }));
  const preset = (await searchParams).course;
  return <UploadWizard courses={courses} presetCourse={courses.some((c) => c.id === preset) ? preset : undefined} />;
}
