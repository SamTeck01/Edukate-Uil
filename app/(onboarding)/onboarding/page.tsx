import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft01Icon, CheckmarkBadge01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { createClient } from "@/lib/supabase/server";
import { Steps } from "@/features/auth/steps";
import { completeOnboarding } from "@/features/onboarding/actions";
import { CoursesStep } from "@/features/onboarding/courses-step";
import { ProfileStep } from "@/features/onboarding/profile-step";

export const metadata = { title: "Set up — edukate" };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ step?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/onboarding");

  const [{ data: profile }, { data: departments }] = await Promise.all([
    supabase.from("profiles").select("full_name, department_id, level, departments(name)").eq("id", user.id).single(),
    supabase.from("departments").select("id, name").is("archived_at", null).order("name"),
  ]);
  if (!profile || !departments) {
    return <Shell step={1} back={null}><p role="alert" className="mt-8 rounded-2xl bg-danger-soft p-4 text-sm">We couldn’t load your details. <Link href="/onboarding" className="font-semibold underline">Try again</Link></p></Shell>;
  }

  const requested = Number((await searchParams).step) || 1;
  // Course step needs department + level; send the student back to fix them first.
  const step = requested >= 2 && (!profile.department_id || !profile.level) ? 1 : Math.min(Math.max(requested, 1), 3);

  if (step === 1) {
    return (
      <Shell step={1} back="/" backLabel="Back to home">
        <Steps step={1} label="your details" />
        <h1 className="mt-3.5 text-[32px] font-medium leading-[1.05] tracking-[-0.035em]">Check your<br /><span className="font-normal text-grey-text">study</span> details</h1>
        <p className="mt-2 text-sm text-text-2">We use these to show the right courses. Fix anything that’s wrong.</p>
        <ProfileStep fullName={profile.full_name} departmentId={profile.department_id} level={profile.level} departments={departments} />
      </Shell>
    );
  }

  if (step === 2) {
    const [{ data: courses, error }, { data: mine }] = await Promise.all([
      supabase.from("courses").select("id, code, title").is("archived_at", null).eq("department_id", profile.department_id!).eq("level", profile.level!).order("code"),
      supabase.from("student_courses").select("course_id").eq("student_id", user.id),
    ]);
    return (
      <Shell step={2} back="/onboarding?step=1" backLabel="Back to your details">
        <Steps step={2} label="your courses" />
        <h1 className="mt-3.5 text-[32px] font-medium leading-[1.05] tracking-[-0.035em]">Pick your<br /><span className="font-normal text-grey-text">courses</span> this semester</h1>
        <p className="mt-2 text-sm text-text-2">Showing {profile.departments?.name}, {profile.level} level. You can change these any time.</p>
        {error ? (
          <p role="alert" className="mt-6 rounded-2xl bg-danger-soft p-4 text-sm">We couldn’t load courses. <Link href="/onboarding?step=2" className="font-semibold underline">Try again</Link></p>
        ) : (
          <CoursesStep courses={courses ?? []} initial={(mine ?? []).map((m) => m.course_id)} />
        )}
      </Shell>
    );
  }

  const first = profile.full_name.split(/\s+/)[0] || "there";
  return (
    <Shell step={3} back="/onboarding?step=2" backLabel="Back to your courses" hideSkip>
      <Steps step={3} label="all set" />
      <div className="mt-10 flex flex-col items-center rounded-[28px] bg-white px-6 py-8 text-center shadow-card">
        <span className="flex size-24 items-center justify-center rounded-full bg-[radial-gradient(circle_at_32%_28%,#D9FDB9,var(--lime)_62%,var(--lime-deep))] shadow-[0_14px_30px_-10px_rgba(107,209,42,0.75)]">
          <Icon icon={CheckmarkBadge01Icon} size={40} />
        </span>
        <h1 className="mt-5 text-[30px] font-medium leading-[1.1] tracking-[-0.03em]">Welcome, {first}.<br /><span className="font-normal text-grey-text">You’re all set.</span></h1>
        <p className="mt-2.5 max-w-[300px] text-text-3">Open a material from your courses, then ask Buhari to explain it or quiz you on it.</p>
        <form action={completeOnboarding} className="mt-6 w-full">
          <button type="submit" className="btn-lime flex h-14 w-full items-center justify-center rounded-full font-semibold">Go to my dashboard</button>
        </form>
      </div>
    </Shell>
  );
}

function Shell({ children, back, backLabel = "Back", hideSkip, step }: { children: React.ReactNode; back: string | null; backLabel?: string; hideSkip?: boolean; step: number }) {
  return (
    <div className="relative min-h-dvh overflow-x-clip" data-step={step}>
      <main className="relative mx-auto max-w-[440px] px-5 pb-10 pt-8 sm:pt-12">
        <header className="flex items-center justify-between">
          {back ? (
            <Link href={back} aria-label={backLabel} className="flex size-11 items-center justify-center rounded-full bg-white shadow-card"><Icon icon={ArrowLeft01Icon} /></Link>
          ) : <span />}
          {!hideSkip && (
            <form action={completeOnboarding}>
              <button type="submit" className="min-h-11 px-2.5 text-sm font-semibold text-text-2">Skip for now</button>
            </form>
          )}
        </header>
        {children}
      </main>
    </div>
  );
}
