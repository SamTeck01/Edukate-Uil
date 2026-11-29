import { File01Icon, Note01Icon, PresentationBarChart01Icon, FileEditIcon, TextIcon, BookOpen02Icon } from "@hugeicons/core-free-icons";
import type { Enums } from "@/lib/supabase/types";

export const MATERIAL_TYPE: Record<Enums<"material_type">, { label: string; icon: typeof File01Icon; tone: string }> = {
  lecture_note: { label: "Lecture note", icon: Note01Icon, tone: "bg-mint text-mint-fg" },
  slides: { label: "Slides", icon: PresentationBarChart01Icon, tone: "bg-lavender text-lavender-fg" },
  past_question: { label: "Past question", icon: FileEditIcon, tone: "bg-peach text-peach-fg" },
  handout: { label: "Handout", icon: TextIcon, tone: "bg-teal text-teal-fg" },
  practical: { label: "Practical", icon: BookOpen02Icon, tone: "bg-mint text-mint-fg" },
  other: { label: "Material", icon: File01Icon, tone: "bg-surface-2 text-text-3" },
};

export const PROGRESS_LABEL = { opened: "Opened", in_progress: "In progress", completed: "Completed" } as const;

// Kept here (not in actions.ts): "use server" files may only export async functions.
export const REPORT_REASONS = ["Wrong course or details", "Poor quality or unreadable", "Duplicate", "Copyright concern", "Inappropriate content", "Other"] as const;
