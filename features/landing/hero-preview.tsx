import { ArrowLeft01Icon, CheckmarkCircle02Icon, Mic01Icon, MoreHorizontalIcon, SentIcon, SparklesIcon, Target02Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";

/** Illustrative product preview (not real data) — the phone with Buhari plus two floating cards. */
export function HeroPreview() {
  return (
    <figure aria-label="Preview of Buhari explaining a lecture and quizzing a student" className="relative mt-16 flex items-end justify-center gap-7 md:mt-[72px]">
      <div aria-hidden="true" className="drift-l mb-[120px] hidden md:block"><div className="bob w-[290px] rounded-[24px] bg-white p-[18px] shadow-card md:block">
        <div className="flex items-center justify-between"><p className="font-semibold">Continue learning</p><span className="text-[13px] text-grey-text">2h ago</span></div>
        <div className="mt-3.5 flex items-center gap-3">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-[conic-gradient(var(--lime)_0_62%,var(--mist)_62%_100%)]">
            <span className="flex size-11 items-center justify-center rounded-full bg-white text-[13px] font-bold">62%</span>
          </div>
          <div><p className="text-[15px] font-semibold">Reaction Mechanisms</p><p className="text-[13px] text-text-2">CHM 201 · page 14 of 32</p></div>
        </div>
        <span className="mt-3.5 flex h-[42px] items-center justify-center rounded-full bg-ink text-sm font-semibold text-white">Continue</span>
      </div></div>

      <div aria-hidden="true" className="phone-in w-[300px] shrink-0 rounded-[48px] bg-ink p-2.5 shadow-[0_40px_80px_-30px_rgba(29,33,26,0.55)] sm:w-[330px]">
        <div className="flex h-[560px] flex-col overflow-hidden rounded-[38px] bg-[#EEF2F4] sm:h-[600px]">
          <div className="flex items-center justify-between px-4 pb-2.5 pt-[18px]">
            <span className="flex size-9 items-center justify-center rounded-full bg-white"><Icon icon={ArrowLeft01Icon} size={18} /></span>
            <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-xs font-semibold"><Icon icon={SparklesIcon} size={14} className="text-mint-fg" />Buhari · CHM 201</span>
            <span className="flex size-9 items-center justify-center rounded-full bg-white"><Icon icon={MoreHorizontalIcon} size={18} /></span>
          </div>
          <div className="flex flex-1 flex-col gap-3 px-3.5 py-2 text-[13px]">
            <div style={{ animationDelay: "900ms" }} className="chat-step max-w-[78%] self-end rounded-[16px_16px_4px_16px] bg-[#D6EFC1] px-3 py-2.5">Explain SN2 reactions simply</div>
            <div style={{ animationDelay: "1700ms" }} className="chat-step flex items-start gap-2">
              <Orb />
              <div className="rounded-[16px_16px_16px_4px] bg-white px-3 py-2.5 leading-[1.45]">
                In an SN2 reaction, the nucleophile attacks the carbon from the back while the leaving group departs, all in one step.
                <span className="mt-2 inline-flex rounded-full bg-[#EEF2F4] px-2 py-[3px] text-[11px] font-semibold">Lecture 4 · p. 15</span>
              </div>
            </div>
            <div style={{ animationDelay: "2500ms" }} className="chat-step max-w-[78%] self-end rounded-[16px_16px_4px_16px] bg-[#D6EFC1] px-3 py-2.5">Quiz me on it</div>
            <div style={{ animationDelay: "3100ms" }} className="chat-step flex items-start gap-2">
              <Orb />
              <div className="rounded-[16px_16px_16px_4px] bg-white px-3 py-2.5">Question 1 of 5: Why is SN2 slower at a tertiary carbon?</div>
            </div>
          </div>
          <div className="px-3 pb-3.5 pt-2.5">
            <div className="mb-2 flex gap-1.5 text-[11px] font-semibold">
              {["Make flashcards", "Simplify", "Key points"].map((c) => <span key={c} className="rounded-full bg-white px-2.5 py-1.5">{c}</span>)}
            </div>
            <div className="flex items-center gap-2 rounded-[20px] border border-[#CFEFB4] bg-white py-2.5 pl-3.5 pr-2.5">
              <span className="flex-1 text-[13px] text-grey-text">Ask about this material…</span>
              <span className="flex size-8 items-center justify-center rounded-full border border-[#E2E8EB]"><Icon icon={Mic01Icon} size={16} /></span>
              <span className="flex size-8 items-center justify-center rounded-full bg-lime"><Icon icon={SentIcon} size={16} /></span>
            </div>
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="drift-r mb-[200px] hidden md:block"><div className="bob [animation-delay:2.4s] w-[290px] rounded-[24px] bg-white p-[18px] shadow-card md:block">
        <div className="flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-full bg-teal text-teal-fg"><Icon icon={Target02Icon} /></span>
          <div><p className="text-[15px] font-semibold">Quiz result</p><p className="text-[13px] text-text-2">PHY 203 · Lecture 2</p></div>
        </div>
        <p className="mt-3.5 text-[40px] font-semibold leading-none tracking-[-0.03em]">8<span className="font-normal text-grey-text">/10</span></p>
        <div className="mt-3 flex gap-1">
          {[1, 1, 1, 1, 0].map((on, i) => <span key={i} className={`h-1.5 flex-1 rounded-md ${on ? "bg-lime" : "bg-[#E2E8EB]"}`} />)}
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-[13px] text-text-3"><Icon icon={CheckmarkCircle02Icon} size={14} />Revisit: circular motion</p>
      </div></div>
    </figure>
  );
}

function Orb() {
  return (
    <span className="thinking flex size-[26px] shrink-0 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#C8FA9E,var(--lime)_70%)]">
      <Icon icon={SparklesIcon} size={14} />
    </span>
  );
}
