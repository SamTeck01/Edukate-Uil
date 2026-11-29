import { Analytics01Icon, BookOpen02Icon, CheckmarkBadge01Icon, DashboardSquare01Icon, FlagIcon, LibraryIcon, Megaphone01Icon, UserMultiple02Icon } from "@hugeicons/core-free-icons";

/** The 8 admin modules (docs/spec/s26-admin-panel.md). `built` ones have their own route. */
export const ADMIN_MODULES = [
  { id: "A-01", slug: "", href: "/admin", label: "Overview", icon: DashboardSquare01Icon, built: false, blurb: "Pending uploads, open reports, new students and Buhari activity." },
  { id: "A-02", slug: "review", href: "/admin/review", label: "Review queue", icon: CheckmarkBadge01Icon, built: true, blurb: "" },
  { id: "A-03", slug: "library", href: "/admin/library", label: "Library", icon: LibraryIcon, built: false, blurb: "Manage every material, toggle Verified, replace files, staff upload." },
  { id: "A-04", slug: "courses", href: "/admin/courses", label: "Courses", icon: BookOpen02Icon, built: false, blurb: "Departments, courses, bulk import and exam timetable." },
  { id: "A-05", slug: "reports", href: "/admin/reports", label: "Reports", icon: FlagIcon, built: false, blurb: "Material reports and flagged Buhari answers." },
  { id: "A-06", slug: "students", href: "/admin/students", label: "Students", icon: UserMultiple02Icon, built: false, blurb: "Search students, suspend, change roles." },
  { id: "A-07", slug: "announcements", href: "/admin/announcements", label: "Announcements", icon: Megaphone01Icon, built: false, blurb: "Compose and schedule announcements." },
  { id: "A-08", slug: "buhari", href: "/admin/buhari", label: "Buhari health", icon: Analytics01Icon, built: false, blurb: "Questions per day, flagged answers and AI cost." },
] as const;
