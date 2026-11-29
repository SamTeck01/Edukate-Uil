import { ArrowUpRight01Icon, Clock01Icon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { COMMUNITY_IS_EXTERNAL, COMMUNITY_URL } from "@/lib/community";

export const metadata = { title: "Community · edukate" };

const FOCUS = ["Study skills", "Technology and digital skills", "AI for learning", "Career development", "Academic support"];
const RULES = ["Be respectful; moderators keep it on-topic.", "Ask and answer course questions.", "Share what you know and credit your sources."];

export default function Page() {
  return (
    <div className="mx-auto max-w-xl pb-6">
      <h1 className="text-[28px] font-medium leading-tight tracking-[-0.03em]">Study with <span className="font-semibold">your coursemates</span></h1>
      <p className="mt-2 text-[15px] text-text-2">The Edukate community is where students share tips, ask questions and hear about new features.</p>

      <section className="mt-5 rounded-[24px] bg-white p-5 shadow-card">
        <h2 className="text-base font-semibold">What to expect</h2>
        <p className="mt-1 text-sm text-text-2">Two virtual learning sessions per month, focused on:</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {FOCUS.map((f) => <li key={f} className="rounded-full bg-mist px-3.5 py-1.5 text-sm font-medium">{f}</li>)}
        </ul>
        <p className="mt-4 text-sm text-text-2">Session dates are announced inside the community.</p>
      </section>

      <section className="mt-4 rounded-[24px] bg-white p-5 shadow-card">
        <h2 className="text-base font-semibold">Community rules</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-text-2">{RULES.map((r) => <li key={r}>{r}</li>)}</ul>
      </section>

      <div className="mt-5">
        {COMMUNITY_IS_EXTERNAL ? (
          <>
            <a href={COMMUNITY_URL} target="_blank" rel="noopener noreferrer" className="btn-lime flex h-14 items-center justify-center gap-2 rounded-full text-base font-semibold text-ink">
              Join the community <Icon icon={ArrowUpRight01Icon} size={20} />
            </a>
            <p className="mt-2 text-center text-xs text-grey-text">Opens in a new tab</p>
          </>
        ) : (
          <div className="flex items-start gap-3 rounded-[24px] bg-white p-5 shadow-card" role="status">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-mint text-mint-fg"><Icon icon={Clock01Icon} size={20} /></span>
            <div>
              <h2 className="text-base font-semibold">Community link coming soon</h2>
              <p className="mt-1 text-sm text-text-2">We’re still setting up the community space. The join link will appear here as soon as it’s ready.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
