import Link from "next/link";
import {
  AtomIcon, CheckmarkCircle02Icon, File01Icon, LibraryIcon, Add01Icon, Search01Icon, SecurityCheckIcon,
  SparklesIcon, Target02Icon, Analytics01Icon, CardsIcon, UserGroupIcon, Shield01Icon,
} from "@hugeicons/core-free-icons";
import { Icon } from "@/components/ui/icon";
import { Logo } from "@/components/ui/logo";
import { HeroPreview } from "@/features/landing/hero-preview";
import { RevealObserver } from "@/features/landing/reveal-observer";
import { COMMUNITY_IS_EXTERNAL, COMMUNITY_URL } from "@/lib/community";

const h2 = "text-[clamp(34px,4.6vw,52px)] font-medium leading-[1.04] tracking-[-0.04em]";
const card = "rounded-[28px] border border-white/90 bg-white shadow-[0_14px_40px_-24px_rgba(29,33,26,0.22)]";

// FAQ answers state only what the spec guarantees. Pricing is unconfirmed, so it is not answered here.
const FAQ = [
  { q: "Which courses are covered?", a: "Courses from the departments of the Faculty of Physical Sciences, University of Ibadan. Open the library to see what is available for your department and level." },
  { q: "Can I upload my own materials?", a: "Yes. Uploads are checked for duplicates and reviewed before other students can see them. You can follow each upload's status in My Uploads." },
  { q: "Does Buhari ever make things up?", a: "Buhari answers from the material you have open and points to the page. When the material doesn't cover a question, Buhari tells you instead of guessing." },
  { q: "Who can see my progress?", a: "Only you. Your progress, quiz results and conversations with Buhari are private to your account." },
];

export default function LandingPage() {
  const communityProps = COMMUNITY_IS_EXTERNAL ? { target: "_blank", rel: "noopener noreferrer" } : {};
  return (
    <div className="overflow-x-clip">
      <section className="relative bg-[linear-gradient(rgba(29,33,26,0.045)_1px,transparent_1px),linear-gradient(90deg,rgba(29,33,26,0.045)_1px,transparent_1px)] bg-[size:64px_64px] pb-10">
        <div aria-hidden="true" className="absolute left-1/2 top-[260px] -ml-[450px] h-[620px] w-[900px] rounded-full bg-[radial-gradient(circle,rgba(136,239,68,0.38),rgba(136,239,68,0)_62%)]" />
        <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(231,238,242,0)_60%,var(--mist)_100%)]" />
        <div className="relative mx-auto max-w-[1200px] px-4 sm:px-6">
          <header className="flex items-center justify-between gap-4 py-[22px]">
            <Link href="/" aria-label="edukate home" className="min-h-11 content-center"><Logo /></Link>
            <nav aria-label="Sections" className={`${card} hidden gap-7 px-[26px] py-2.5 text-[15px] font-medium text-text-4 md:flex`}>
              <a href="#features">Features</a><a href="#how">How it works</a><a href="#buhari">Buhari</a><a href="#faq">FAQ</a>
            </nav>
            <div className="flex gap-2">
              <Link href="/login" className="hidden h-11 items-center rounded-full px-[18px] text-[15px] font-semibold sm:flex">Log in</Link>
              <Link href="/register" className="btn-lime flex h-11 items-center rounded-full px-5 text-[15px] font-semibold">Get started</Link>
            </div>
          </header>

          <div className="pt-12 text-center md:pt-16">
            <p className={`${card} hero-in inline-flex items-center gap-2 !rounded-full py-[7px] pl-2 pr-3.5 text-sm font-semibold`}>
              <span className="flex size-6 items-center justify-center rounded-full bg-mint text-mint-fg"><Icon icon={AtomIcon} size={14} /></span>
              For Physical Sciences students at UI
            </p>
            <h1 className="mx-auto mt-[22px] max-w-[1060px] text-[clamp(40px,6.4vw,84px)] font-medium leading-none tracking-[-0.045em]">
              <span className="hero-in inline-block" style={{ animationDelay: "80ms" }}>Your materials.</span>{" "}
              <span className="hero-in inline-block font-normal text-grey-text" style={{ animationDelay: "160ms" }}>Your learning.</span>{" "}
              <span className="hero-in inline-block" style={{ animationDelay: "240ms" }}>Your progress.</span>
            </h1>
            <p className="hero-in mx-auto mt-[22px] max-w-[540px] text-lg text-text-3 sm:text-[19px]" style={{ animationDelay: "300ms" }}>
              Every course material in one place, and Buhari, a study assistant that explains them, quizzes you on them and tracks what you’ve covered.
            </p>
            <div className="hero-in mt-8 flex flex-wrap justify-center gap-2.5" style={{ animationDelay: "380ms" }}>
              <Link href="/register" className="btn-lime flex h-14 items-center rounded-full px-[30px] text-[17px] font-semibold">Get Started</Link>
              <Link href="/library" className={`${card} flex h-14 items-center gap-2 !rounded-full px-[26px] text-[17px] font-semibold`}>
                <Icon icon={LibraryIcon} />Explore Library
              </Link>
            </div>
          </div>
          <HeroPreview />
        </div>
      </section>

      <main className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <section id="features" className="scroll-mt-6 pt-24">
          <h2 data-reveal className={`${h2} max-w-[640px]`}>Everything for your courses, <span className="font-normal text-grey-text">in one calm place.</span></h2>
          <div className="mt-10 grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-3.5">
            <div data-reveal className="lift-card flex min-w-0 flex-wrap gap-6 rounded-[28px] border border-sage-3 bg-[linear-gradient(150deg,#DDF9C3,#ABEB71)] p-7 md:col-span-2">
              <div className="flex-[1_1_240px]">
                <span className="flex size-[52px] items-center justify-center rounded-full bg-white"><Icon icon={SparklesIcon} size={24} /></span>
                <h3 className="mb-1.5 mt-[18px] text-[26px] font-semibold tracking-[-0.02em]">Buhari, your study assistant</h3>
                <p className="max-w-[340px] text-[#3B5A2C]">Summaries, simpler explanations and answers, all taken from the material you have open, with the page it came from.</p>
              </div>
              <div aria-hidden="true" className="flex flex-[1_1_260px] flex-col gap-2 text-sm">
                <div className="pop self-end rounded-[14px_14px_4px_14px] bg-white/60 px-3 py-[9px]">What should I remember for the exam?</div>
                <div style={{ "--b": 3 } as React.CSSProperties} className="pop rounded-[14px_14px_14px_4px] bg-white px-3.5 py-3">Three things: the rate law is second order, inversion of configuration, and steric hindrance slows it. <span className="font-semibold text-success">p. 15–17</span></div>
              </div>
            </div>
            <Feature icon={LibraryIcon} tone="bg-lavender text-lavender-fg" title="Course library" body="Lecture notes, slides, past questions and handouts, by course.">
              <div className="mt-[18px] flex items-center gap-2 rounded-full bg-surface-2 px-3.5 py-2.5 text-sm text-text-2"><Icon icon={Search01Icon} size={16} />Search CHM 201, “mechanisms”…</div>
            </Feature>
            <Feature icon={CardsIcon} tone="bg-peach text-peach-fg" title="Flashcards that come back" body="Rate each card and Edukate brings back the ones you struggle with.">
              <div className="mt-[18px] grid grid-cols-4 gap-1.5 text-center text-[13px] font-semibold">
                <span style={{ "--b": 0 } as React.CSSProperties} className="pop rounded-xl bg-danger-soft py-[9px] text-[#B4433F]">Again</span><span style={{ "--b": 1 } as React.CSSProperties} className="pop rounded-xl bg-peach py-[9px] text-[#B25A26]">Hard</span>
                <span style={{ "--b": 2 } as React.CSSProperties} className="pop rounded-xl bg-mint py-[9px] text-success">Good</span><span style={{ "--b": 3 } as React.CSSProperties} className="pop rounded-xl bg-teal py-[9px] text-[#2E6F75]">Easy</span>
              </div>
            </Feature>
            <Feature icon={Target02Icon} tone="bg-teal text-teal-fg" title="Quizzes from your material" body="Short or standard, with explanations and topics to revisit.">
              <div className="mt-[18px] flex flex-col gap-1.5 text-sm">
                <span className="rounded-[14px] bg-surface-2 px-3.5 py-2.5">A. Primary carbon</span>
                <span className="flex justify-between rounded-[14px] border border-[#9EDC70] bg-lime-soft px-3.5 py-2.5 font-semibold">B. Tertiary carbon <Icon icon={CheckmarkCircle02Icon} size={18} className="text-success" /></span>
              </div>
            </Feature>
            <Feature icon={Analytics01Icon} tone="bg-mint text-mint-fg" title="Progress you can see" body="Materials completed, quiz scores, and what needs revision.">
              <div aria-hidden="true" className="mt-[18px] flex h-16 items-end gap-2">
                {["h-[40%] bg-[#E2E8EB]", "h-[55%] bg-[#E2E8EB]", "h-[48%] bg-[#E2E8EB]", "h-[72%] bg-[#C9F0A6]", "h-full bg-lime"].map((c, b) => <span key={c} style={{ "--b": b } as React.CSSProperties} className={`grow-bar flex-1 rounded-lg ${c}`} />)}
              </div>
            </Feature>
          </div>
        </section>

        <section id="how" className="cv-auto scroll-mt-6 pt-[110px]">
          <h2 data-reveal className={h2}>How it works</h2>
          <ol className="mt-9 grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-3.5">
            {[
              ["Find a material", "Search by course code, title or topic."],
              ["Understand it with Buhari", "Get a summary, ask questions, simplify the hard parts."],
              ["Test yourself", "Quizzes and flashcards made from that material."],
              ["See your progress", "Know what’s done and what to revise next."],
            ].map(([t, d], i) => (
              <li key={t} data-reveal style={{ "--i": i } as React.CSSProperties} className={`${card} lift-card !rounded-[24px] p-6`}>
                <span className={`flex size-9 items-center justify-center rounded-full font-semibold ${i === 1 ? "bg-lime" : "bg-ink text-white"}`}>{i + 1}</span>
                <p className="mb-1 mt-[18px] text-[19px] font-semibold">{t}</p>
                <p className="text-[15px] text-text-2">{d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="buhari" className="cv-auto scroll-mt-6 pt-[110px]">
          <div className="relative flex flex-wrap items-center gap-10 overflow-hidden rounded-[36px] bg-ink p-[clamp(28px,5vw,64px)] text-white">
            <div aria-hidden="true" className="absolute -right-[120px] -top-[120px] size-[420px] glow-drift rounded-full bg-[radial-gradient(circle,rgba(136,239,68,0.35),rgba(136,239,68,0)_65%)]" />
            <div data-reveal className="relative flex-[1_1_360px]">
              <h2 className="text-[clamp(32px,4.2vw,48px)] font-medium leading-[1.05] tracking-[-0.04em]">Buhari answers from your material, <span className="font-normal text-[#9AA39C]">not from guesswork.</span></h2>
              <p className="mt-[18px] max-w-[440px] text-[#B9C1BB]">When the material doesn’t cover something, Buhari tells you so instead of making it up.</p>
            </div>
            <ul className="relative flex flex-[1_1_320px] flex-col gap-3">
              {[
                [File01Icon, "Stays on your document.", "Never switches material without telling you."],
                [SecurityCheckIcon, "Shows the page.", "Each answer points to where it came from."],
                [Shield01Icon, "Your data stays yours.", "Your progress is private to your account."],
              ].map(([icon, b, t], i) => (
                <li key={b as string} data-reveal style={{ "--i": i + 1 } as React.CSSProperties} className="flex items-center gap-3.5 rounded-[20px] border border-white/10 bg-white/[0.06] px-[18px] py-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-lime/15 text-lime"><Icon icon={icon as typeof File01Icon} /></span>
                  <span><b className="font-semibold">{b as string}</b> <span className="text-[#B9C1BB]">{t as string}</span></span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="faq" className="cv-auto scroll-mt-6 pt-[110px]">
          <div className="flex flex-wrap gap-10">
            <h2 data-reveal className={`${h2} flex-[1_1_300px]`}>Questions, <span className="font-normal text-grey-text">answered.</span></h2>
            <div className="flex flex-[2_1_480px] flex-col gap-2.5">
              {FAQ.map(({ q, a }, i) => (
                <details key={q} open={i === 0} data-reveal style={{ "--i": i } as React.CSSProperties} className={`${card} faq !rounded-[22px] px-[22px] py-5`}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                    {q}<Icon icon={Add01Icon} className="faq-icon shrink-0" />
                  </summary>
                  <p className="mt-2.5 text-text-3">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="pt-[110px]">
          <div data-reveal className="flex flex-wrap items-center justify-between gap-6 rounded-[36px] border border-sage-3 bg-[linear-gradient(150deg,#DDF9C3,#A9EB6E)] p-[clamp(28px,5vw,56px)]">
            <div className="flex items-center gap-4">
              <span className="flex size-[60px] shrink-0 items-center justify-center rounded-full bg-[#2F5A20] text-white"><Icon icon={UserGroupIcon} size={26} /></span>
              <div>
                <h2 className="text-[clamp(26px,3.4vw,38px)] font-semibold leading-[1.1] tracking-[-0.03em]">Study with your coursemates</h2>
                <p className="mt-1.5 text-[#3B5A2C]">Join the Edukate community for updates and help.</p>
              </div>
            </div>
            <a href={COMMUNITY_URL} {...communityProps} className="flex h-14 items-center gap-2 rounded-full bg-ink px-7 text-[17px] font-semibold text-white">Join the community</a>
          </div>
        </section>
        <RevealObserver />
      </main>

      <footer className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-5 px-4 pb-12 pt-16 sm:px-6">
        <div className="flex items-center gap-2"><Logo size={26} /><span className="ml-1.5 text-sm text-text-2">Innovation and resilience</span></div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-[22px] text-[15px] font-medium text-text-3">
          <Link href="/about" className="py-3">About</Link>
          <Link href="/feedback" className="py-3">Contact &amp; feedback</Link>
          <Link href="/privacy" className="py-3">Privacy policy</Link>
          <Link href="/terms" className="py-3">Terms of use</Link>
          <a href={COMMUNITY_URL} {...communityProps} className="py-3">Community</a>
        </nav>
      </footer>
    </div>
  );
}

function Feature({ icon, tone, title, body, children }: {
  icon: typeof LibraryIcon; tone: string; title: string; body: string; children: React.ReactNode;
}) {
  return (
    <div data-reveal className={`${card} lift-card p-[26px]`}>
      <span className={`flex size-12 items-center justify-center rounded-full ${tone}`}><Icon icon={icon} /></span>
      <h3 className="mb-1.5 mt-4 text-[21px] font-semibold tracking-[-0.02em]">{title}</h3>
      <p className="text-[15px] text-text-2">{body}</p>
      {children}
    </div>
  );
}
