import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight01Icon, Book02Icon, CloudUploadIcon, Key01Icon, Logout03Icon, School01Icon, Settings02Icon, UserEdit01Icon, Calendar03Icon, Timer02Icon, Target02Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { CountUp } from "@/components/ui/count-up";
import { createClient } from "@/lib/supabase/server";
import { resolveAvatarUrl } from "@/lib/storage/avatar-url";
import { logOut } from "@/features/profile/actions";
import { Avatar } from "@/features/profile/avatar";
import { getProfilePage } from "@/features/profile/queries";
import { SavedToast } from "@/features/profile/saved-toast";

export const metadata = { title: "Profile — edukate" };

const card = "rounded-[22px] border border-white/90 bg-white shadow-card";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/profile");
  const d = await getProfilePage(user.id);
  const p = d.profile;
  const { saved } = await searchParams;

  return (
    <>
      <SavedToast saved={saved} />
      <div className="flex items-center justify-between">
        <h1 className="text-[34px] font-medium tracking-[-0.035em]">Profile</h1>
        <Link href="/settings" aria-label="Settings" className="flex size-11 items-center justify-center rounded-full bg-white shadow-card"><Icon icon={Settings02Icon} /></Link>
      </div>

      <div className={`${card} mt-4 flex items-center gap-3.5 !rounded-[26px] p-[18px]`}>
        <Link href="/profile/edit" aria-label="Change profile picture" className="relative shrink-0">
          <Avatar name={p.full_name} url={await resolveAvatarUrl(p.avatar_url)} size={72} />
          <span className="absolute -bottom-0.5 -right-0.5 flex size-7 items-center justify-center rounded-full border-[3px] border-white bg-ink text-white"><Icon icon={UserEdit01Icon} size={13} /></span>
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[21px] font-semibold tracking-[-0.02em]">{p.full_name || "Add your name"}</p>
          <p className="truncate text-[13px] text-text-2">{user.email}</p>
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold">
            {p.departments?.name && <span className="rounded-full bg-mint px-2.5 py-1 text-success">{p.departments.name}</span>}
            {p.level && <span className="rounded-full bg-surface-2 px-2.5 py-1">{p.level} level</span>}
          </div>
        </div>
      </div>

      <dl className={`${card} mt-2.5 grid grid-cols-3 p-3.5 text-center`}>
        <div><dd className="text-[22px] font-semibold"><CountUp value={d.completed} /></dd><dt className="text-xs text-text-2">Completed</dt></div>
        <div className="border-x border-[#EDF1F3]"><dd className="text-[22px] font-semibold"><CountUp value={d.uploads} /></dd><dt className="text-xs text-text-2">Uploads</dt></div>
        <div><dd className="text-[22px] font-semibold"><CountUp value={d.courseCodes.length} /></dd><dt className="text-xs text-text-2">Courses</dt></div>
      </dl>

      <h2 className="mb-2.5 mt-[22px] text-base font-semibold text-text-2">Academic</h2>
      <ul className={`${card} px-3.5 py-1`}>
        <Row href="/profile/edit" icon={UserEdit01Icon} tone="bg-lavender text-lavender-fg" title="Edit profile" sub="Name and photo" />
        <Row href="/profile/edit#departmentId" icon={School01Icon} tone="bg-teal text-teal-fg" title="Department & level" sub={[p.departments?.name, p.level].filter(Boolean).join(" · ") || "Not set"} />
        <Row href="/profile/courses" icon={Book02Icon} tone="bg-mint text-mint-fg" title="My courses" sub={d.courseCodes.length ? d.courseCodes.join(", ") : "No courses yet — add some"} />
        <Row href="/my-uploads" icon={CloudUploadIcon} tone="bg-peach text-peach-fg" title="My uploads" sub={d.needsCorrection ? `${d.needsCorrection} need${d.needsCorrection === 1 ? "s" : ""} correction` : d.uploads ? `${d.uploads} upload${d.uploads === 1 ? "" : "s"}` : "Nothing uploaded yet"} alert={d.needsCorrection > 0} last />
      </ul>

      <h2 className="mb-2.5 mt-[22px] text-base font-semibold text-text-2">Study tools</h2>
      <ul className={`${card} px-3.5 py-1`}>
        <Row href="/exams" icon={Calendar03Icon} tone="bg-danger-soft text-[#C2453F]" title="Exam dates" sub="Countdown on your dashboard" />
        <Row href="/focus" icon={Timer02Icon} tone="bg-mint text-mint-fg" title="Focus timer" sub="Timed study sessions" />
        <Row href="/settings#goal" icon={Target02Icon} tone="bg-teal text-teal-fg" title="Weekly goal" sub="Set how much to study each week" last />
      </ul>

      <h2 className="mb-2.5 mt-[22px] text-base font-semibold text-text-2">Account</h2>
      <ul className={`${card} px-3.5 py-1`}>
        <Row href="/profile/password" icon={Key01Icon} tone="bg-surface-2 text-text-3" title="Change password" sub="Requires your current password" last />
      </ul>

      <form action={logOut}>
        <button type="submit" className="mt-4 flex h-[52px] w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-[#E2C2C0] font-semibold text-[#B4433F]">
          <Icon icon={Logout03Icon} />Log out
        </button>
      </form>
    </>
  );
}

function Row({ href, icon, tone, title, sub, last, alert }: { href: string; icon: typeof Key01Icon; tone: string; title: string; sub: string; last?: boolean; alert?: boolean }) {
  return (
    <li className={last ? undefined : "border-b border-[#EDF1F3]"}>
      <Link href={href} className="group flex items-center gap-3 py-3">
        <span className={`flex size-[38px] shrink-0 items-center justify-center rounded-full ${tone}`}><Icon icon={icon} size={19} /></span>
        <span className="min-w-0 flex-1"><span className="block font-semibold">{title}</span><span className={`block truncate text-xs ${alert ? "font-semibold text-[#B25A26]" : "text-text-2"}`}>{sub}</span></span>
        <Icon icon={ArrowRight01Icon} size={18} className="nudge text-text-2 group-hover:translate-x-0.5" />
      </Link>
    </li>
  );
}
