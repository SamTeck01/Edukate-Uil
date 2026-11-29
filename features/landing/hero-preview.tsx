import { ArrowLeft01Icon, CheckmarkCircle02Icon, MoreHorizontalIcon, SparklesIcon, Target02Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { HeroChat } from "./hero-chat";
import { HeroParallax } from "./hero-parallax";

/** Illustrative product preview (not real data) — the phone with Buhari plus two floating cards. */
export function HeroPreview() {
  return (
    <HeroParallax><figure aria-label="Preview of Buhari explaining a lecture and quizzing a student" className="relative mt-16 flex items-end justify-center gap-7 md:mt-[72px]">
      <div aria-hidden="true" className="drift-l mb-[120px] hidden md:block"><div data-par="-1" className="par"><div className="bob w-[290px] rounded-[24px] bg-white p-[18px] shadow-card md:block">
        <div className="flex items-center justify-between"><p className="font-semibold">Continue learning</p><span className="text-[13px] text-grey-text">2h ago</span></div>
        <div className="mt-3.5 flex items-center gap-3">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-[conic-gradient(var(--lime)_0_62%,var(--mist)_62%_100%)]">
            <span className="flex size-11 items-center justify-center rounded-full bg-white text-[13px] font-bold">62%</span>
          </div>
          <div><p className="text-[15px] font-semibold">Reaction Mechanisms</p><p className="text-[13px] text-text-2">CHM 201 · page 14 of 32</p></div>
        </div>
        <span className="mt-3.5 flex h-[42px] items-center justify-center rounded-full bg-ink text-sm font-semibold text-white">Continue</span>
      </div></div></div>

      <div aria-hidden="true" className="phone-in w-[300px] shrink-0 rounded-[48px] bg-ink p-2.5 shadow-[0_40px_80px_-30px_rgba(29,33,26,0.55)] sm:w-[330px]">
        <div className="flex h-[560px] flex-col overflow-hidden rounded-[38px] bg-[#EEF2F4] sm:h-[600px]">
          <div className="flex items-center justify-between px-4 pb-2.5 pt-[18px]">
            <span className="flex size-9 items-center justify-center rounded-full bg-white"><Icon icon={ArrowLeft01Icon} size={18} /></span>
            <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-xs font-semibold"><Icon icon={SparklesIcon} size={14} className="text-mint-fg" />Buhari · CHM 201</span>
            <span className="flex size-9 items-center justify-center rounded-full bg-white"><Icon icon={MoreHorizontalIcon} size={18} /></span>
          </div>
          <HeroChat />
        </div>
      </div>

      <div aria-hidden="true" className="drift-r mb-[200px] hidden md:block"><div data-par="1" className="par"><div className="bob [animation-delay:2.4s] w-[290px] rounded-[24px] bg-white p-[18px] shadow-card md:block">
        <div className="flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-full bg-teal text-teal-fg"><Icon icon={Target02Icon} /></span>
          <div><p className="text-[15px] font-semibold">Quiz result</p><p className="text-[13px] text-text-2">PHY 203 · Lecture 2</p></div>
        </div>
        <p className="mt-3.5 text-[40px] font-semibold leading-none tracking-[-0.03em]">8<span className="font-normal text-grey-text">/10</span></p>
        <div className="mt-3 flex gap-1">
          {[1, 1, 1, 1, 0].map((on, i) => <span key={i} className={`h-1.5 flex-1 rounded-md ${on ? "bg-lime" : "bg-[#E2E8EB]"}`} />)}
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-[13px] text-text-3"><Icon icon={CheckmarkCircle02Icon} size={14} />Revisit: circular motion</p>
      </div></div></div>
    </figure></HeroParallax>
  );
}

