# CLAUDE.md — Edukate-UIl

You are building **Edukate-UIl**, a mobile-first study platform for students of the Faculty of Physical Sciences, University of Ibadan, with an AI study assistant called **Buhari**.

Core journey every release is judged by:
**Sign up → Find a course → Open a material → Understand it with Buhari → Test understanding → See progress.**

## Approved design
All 24 screens + landing: https://claude.ai/artifact/T16K2oWguy5twcsH9kzcNA (open the artboard named after the screen, e.g. "07 Library").
Tokens & rules: `docs/DESIGN-STUDY.md`. Font Urbanist; icons Hugeicons (`@hugeicons/react` + `@hugeicons/core-free-icons`, stroke 1.5); mist #E7EEF2, ink #1D211A, lime #88EF44 (Buhari + primary only), grey text #8D958F; cards white radius 20–24; pill buttons; floating pill bottom nav. Match the artboard, don't reinvent it.
**Local copy of every artboard:** `docs/design/<Name>.dc.html` (student app + Admin page `Admin*.dc.html`) (index: `docs/design/canvas.json`, `title` = screen name). Read the artboard's HTML for exact sizes, colours and copy before building a screen. Design tokens are in `app/globals.css` — use them, not raw hexes.
Motion: follow `docs/MOTION.md` (tokens, per-screen behaviour, reduced-motion rules) and the canvas artboard "Motion system" (local copy `docs/design/Motion.dc.html`). Use Framer Motion (`motion/react`) for layout/shared elements; CSS for the rest.
Logo (chosen: "Progress E", artboard "Logo concepts" option C): files in `public/` — `logo-mark.svg` (light bg), `logo-mark-dark.svg` (dark bg), `app-icon.svg` (PWA/app icon), `favicon.svg`. Wordmark = "edukate", lowercase, Urbanist 700, letter-spacing -0.045em, set beside the mark. The lime orb is Buhari's avatar, not the logo.

## Read before any work
1. `PROGRESS.md` — what is done, what is next. Work ONLY on the current ticket.
2. `docs/ARCHITECTURE.md` — stack, folders, data model, conventions.
3. `docs/spec/00-26-global-acceptance-criteria.md` and `docs/spec/00-28-definition-of-done.md`.
4. The spec file(s) for the screen you are building (`docs/spec/sNN-*.md`). Do not read the whole spec folder.
5. The ticket in `docs/tickets/`.

## Stack (do not change without PM approval)
Next.js 15 (App Router) · TypeScript (strict) · Tailwind CSS · shadcn/ui · Supabase (Auth, Postgres, Storage, pgvector, RLS) · Zod · TanStack Query where client caching is needed · react-pdf (pdf.js) for the viewer · Vercel AI SDK for Buhari · Vitest + Playwright for tests.

## Hard rules
- **Mobile-first.** Design at 360px wide first, then tablet/desktop. No horizontal overflow. Tap targets ≥ 44px. Bottom nav on mobile: Home, Library, My Learning, Ask Buhari, Profile.
- **Every data screen has 4 states:** loading (skeleton), empty (reason + next action), error (readable message + retry), success (confirmation). Never a blank page.
- **No fake content.** No invented statistics, testimonials, or claims — especially on the landing page. Stats come from real data.
- **Security:** RLS on every table. Students only read/write their own private data. Never expose the service-role key to the client. Admin routes are not reachable by students. Validate every upload (type + size) on the server.
- **Buhari must stay grounded:** answer from the selected material, cite pages when possible, and say so when the source does not support an answer. Never silently switch materials.
- Validate all form input with Zod on client AND server. Prevent double-submits.
- Keep components small; put shared UI in `components/ui`, feature code in `features/<name>`.
- No new dependency without a one-line justification in the PR/commit message.

## Definition of Done (a screen is NOT done until all pass)
- [ ] Matches the spec's content and layout
- [ ] Works at 360px, 768px, 1280px
- [ ] Every button and link works
- [ ] Shows real data (no hard-coded placeholders)
- [ ] Loading, empty, success and error states implemented
- [ ] Every acceptance-criteria bullet in the screen's spec file passes
- [ ] Student data is protected (RLS verified)
- [ ] `pnpm lint && pnpm typecheck && pnpm test` pass
- [ ] Motion matches docs/MOTION.md, every tap gives feedback within 100 ms, reduced-motion path works
- [ ] `PROGRESS.md` updated

## Workflow (one ticket at a time)
1. **Build session:** implement the ticket. Finish with a short summary + list of each acceptance criterion and how it was met.
2. **QA session (fresh session):** using `docs/QA_PROMPT.md`, verify the screen against its spec criteria and DoD. Report PASS/FAIL per bullet. Fix FAILs, then re-check.
3. **Founder check:** SamTeck tests the flow on his phone and ticks the screen in `PROGRESS.md`.

Never mark a ticket done because it "looks finished". Commit after each ticket: `feat(sNN): <screen> — <summary>`.
