# Sprint 0 + 1 tickets

Each ticket = one build session. Paste: *"Read CLAUDE.md and PROGRESS.md, then do ticket TX.X from docs/tickets/sprint-1.md."*

---
## T0.1 — Scaffold
- `pnpm create next-app` (TS, App Router, Tailwind, ESLint, `src/` off), add shadcn/ui, lucide-react, zod, @supabase/ssr, vitest, playwright.
- `lib/supabase/{server,client,middleware}.ts`; `middleware.ts` refreshes session and redirects unauthenticated users away from `(student)` routes to `/login?next=…`, and logged-in users away from `/login` and `/register`.
- Scripts: `dev`, `build`, `lint`, `typecheck`, `test`, `e2e`. `.env.example` per ARCHITECTURE.md.
- **Done when:** app runs, `/` renders, the protected route redirects, and all scripts pass.

## T0.2 — Database
- Apply `supabase/migrations/0001_core.sql` and `supabase/seed.sql`. Generate types to `lib/supabase/types.ts`.
- **Done when:** a test proves student A cannot select student B's profile, progress or pending material.

## T0.3 — App shell + shared states
- `(student)/layout.tsx`: bottom nav on mobile (Home, Library, My Learning, Ask Buhari, Profile) with the active state shown by more than colour; sidebar ≥1024px; header with notifications bell placeholder and community link.
- `components/ui/{skeleton,empty-state,error-state}.tsx`, toast provider.
- **Done when:** nav works at 360px, the current section is identifiable, and there is no overflow.

---
## T1.1 — S01 Landing page  → `docs/spec/s01-landing-page.md`
Hero with "Your materials. Your learning. Your progress.", Get Started → `/register`, Explore Library → `/library` (prompts login if not signed in), offers section, how-it-works, community section (`NEXT_PUBLIC_COMMUNITY_URL`), and a footer. **No fake stats or testimonials.** Lighthouse mobile performance ≥ 90.

## T1.2 — S02 Registration → `s02-registration.md`
Fields: full name, email, password + confirm (show/hide, visible rules: ≥8 chars, letter + number), department select, level select, terms checkbox. Zod on client and server. `supabase.auth.signUp` with metadata (full_name, department_id, level). Duplicate email → friendly error. Button disabled with a spinner while submitting. Success → verify-email notice or `/onboarding`.

## T1.3 — S03 Login → `s03-login.md`
Email, password (show/hide), Forgot password link, Create account link. Generic error "Email or password is incorrect" (never reveal which). Respect `?next=`. Session persists across navigation.

## T1.4 — S04 Password recovery → `s04-password-recovery.md`
`/forgot-password` → `resetPasswordForEmail`, always shows the same confirmation (no account enumeration). `/reset-password` handles the recovery link, sets a new password with the same rules, and confirms → login.

## T1.5 — S05 Onboarding → `s05-student-onboarding.md`
Step 1: confirm or correct name, department, level. Step 2: courses filtered by department + level, with search and multi-select, saved to `student_courses`. Step 3: welcome → `/dashboard`; set `profiles.onboarded = true`. A "Skip for now" option is always available. Dashboard redirects to onboarding only while `onboarded = false`.

## T1.6 — S06 Dashboard → `s06-student-dashboard.md`
Greeting with first name, department and level. My Courses cards (code, title, count of approved materials). Continue Learning (from `material_progress`). New Materials (approved, in selected courses, newest). Progress stats (completed count; quizzes show 0 or an empty state until Sprint 3). Buhari shortcut and community link. Each empty section gets a next action (e.g. "Add courses", "Browse library").

## T1.7 — S19 Profile → `s19-profile.md`
View and edit name, avatar (storage bucket `avatars`, public), department and level, selected courses. Change password (requires the current password via re-auth). Log out clears the session and redirects to `/`. Role is never editable (enforced by the DB trigger).
