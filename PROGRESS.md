# PROGRESS — Edukate-UIl

Status key: `[ ]` todo · `[~]` in progress · `[B]` built · `[Q]` QA passed · `[x]` founder-approved
**Current ticket:** A5 focus timer + A9 exam countdown, A6 goals, T5.2, T5.5, T5.6, T5.7, A2 (rest built; awaiting QA + founder walkthrough)

## Design — DONE 2026-11-28
- [x] Research (docs/DESIGN-STUDY.md) and visual direction
- [x] Landing (web, responsive) + all 24 student screens on the design canvas (link in CLAUDE.md)
- [x] Logo: Progress E (public/)
- [x] Motion system (docs/MOTION.md + canvas board)
- [x] Admin panel designs (canvas page "Admin": all 8 modules A-01 to A-08)
- [ ] Not yet designed: onboarding steps 1 and 3, upload steps 1, 2, 4 and 5, voice-mode screen, desktop layouts of app screens (build them from the same components)

## Sprint 0 — Setup
- [B] T0.1 Scaffold Next.js + Tailwind + shadcn + Supabase clients + middleware, lint/typecheck/test scripts
- [B] T0.2 Run migration `0001_core.sql`, seed departments/courses (`seed.sql`)
- [B] T0.3 App shell: student layout, bottom nav (mobile) / sidebar (desktop), shared Skeleton/EmptyState/ErrorState/Toast
- [B] T0.4 Motion foundation: motion tokens as CSS vars, `motion/react` installed, shared Button/Toggle/Tabs/Chip/Toast/Skeleton with their micro-interactions, Progress-E logo loader, reduced-motion handling (docs/MOTION.md)

## Sprint 1 — Core foundation (Priority 1)
- [B] T1.1 S01 Landing page — `docs/spec/s01-landing-page.md`
- [B] T1.2 S02 Registration — `s02-registration.md`
- [B] T1.3 S03 Login — `s03-login.md`
- [B] T1.4 S04 Password recovery — `s04-password-recovery.md`
- [B] T1.5 S05 Onboarding — `s05-student-onboarding.md`
- [B] T1.6 S06 Dashboard — `s06-student-dashboard.md` (sections may show empty states until Sprint 2/3 data exists)
- [B] T1.7 S19 Profile — `s19-profile.md`
- [ ] Sprint 1 founder walkthrough on phone

## Sprint 2 — Academic library (Priority 2)
- [B] T2.1 S07 Library + search + filters
- [B] T2.2 S08 Course page
- [B] T2.3 S09 Material details + PDF viewer
- [B] T2.4 S10 Upload + duplicate detection
- [B] T2.5 S11 My Uploads
- [B] T2.6 Admin shell: /admin layout + sidebar, server-side role guard, audit_log table (spec: docs/spec/s26-admin-panel.md)
- [B] T2.7 A-02 Review queue (approve / request correction / reject + notifications) — must ship with T2.4 Upload
- [B] T2.8 A-04 Courses & departments + CSV/XLSX import + exam timetable
- [B] T2.9 A-03 Library management + staff upload
- [ ] Sprint 2 founder walkthrough

## Sprint 3 — Buhari AI (Priority 3)
- [B] T3.0 Ingestion pipeline: PDF text → page-tagged chunks → embeddings (migration 0002)
- [B] T3.1 S12 Buhari home
- [ ] T3.2 S13 AI summary (+ simplified explanations)
- [ ] T3.3 S14 Ask Buhari about a material
- [B] T3.4 S15 Flashcards
- [B] T3.5 S16 Quiz + results
- [B] T3.2 S13 AI summary (+ simplified explanations)
- [B] T3.3 S14 Ask Buhari about a material
- [ ] T3.4 S15 Flashcards
- [ ] T3.5 S16 Quiz + results
- [ ] Sprint 3 founder walkthrough

## Sprint 4 — Learning system (Priority 4)
- [ ] T4.1 S17 My Learning + progress tracking + revision list
- [B] T4.2 S18 Quiz history
- [B] T4.1 S17 My Learning + progress tracking + revision list
- [ ] T4.2 S18 Quiz history

## Sprint 5 — Supporting features (Priority 5)
- [B] T5.1 S20 Notifications
- [B] T5.2 S21 Community
- [B] T5.3 S22 Feedback and reporting
- [B] T5.4 S23 Settings
- [B] T5.5 S24 Access denied + error pages
- [B] T5.6 A-01 Admin overview, A-05 Reports inbox, A-06 Students
- [B] T5.7 A-07 Announcements, A-08 Buhari health
- [ ] Final: full core-journey test on mobile + global acceptance criteria audit

## Added features (spec: docs/spec/s25-added-features.md)
- [B] A4 Spaced-repetition flashcards (with S15) — Sprint 3
- [ ] A1 Guide me mode + A3 quick-action chips (with S14) — Sprint 3
- [ ] A4 Spaced-repetition flashcards (with S15) — Sprint 3
- [B] A1 Guide me mode + A3 quick-action chips (with S14) — Sprint 3
- [ ] A2 Voice mode — Sprint 3
- [B] A5 Focus timer + A9 exam countdown (dashboard) — Sprint 4
- [B] A6 Study goals & reminders — Sprint 4/5
- [B] A8 Activity feed (with S17) — Sprint 4
- [ ] A7 Scan a page (OCR) — Release 1.1 unless budget approved

## Decisions log
- 2026-11-28: Founder added features A1–A9 (Guide me, voice, chat chips, spaced repetition, focus timer, goals/reminders, scan, activity feed, exam countdown).
- 2026-11-28: Stack = Next.js + Supabase + pgvector; built in Claude cloud sessions, one ticket per build session, fresh session for QA.
- 2026-11-28: T0.1 uses Hugeicons (per CLAUDE.md/design) instead of lucide-react named in the ticket; shadcn init still lists lucide as its icon library for generated components.
- 2026-11-28: Approved design copied into docs/design/ (26 artboards); full token set from the artboards added to app/globals.css.
- 2026-11-28: Supabase project `edukate-uil` (ref dmfgewlrvvjekvlqhlpw, eu-west-2) created. Applied 0001_core + 0001a_hardening, seeded placeholder departments/courses. RLS isolation test: `supabase/tests/rls_isolation.sql` (run in SQL editor; rolls back, raises on failure) — 7/7 pass. Seed data is still PLACEHOLDER (open question 1). Advisor: is_staff() left executable and pg_trgm left in public, on purpose (see 0001a).
- 2026-11-28: T0.3 — test account e2e-student@edukate.test created for Playwright signed-in flows (password in .env.local only). Added sonner (toasts, shadcn's toast) and @next/env (load .env.local in Playwright).
- 2026-11-28: T1.1 — headline uses the spec's wording with full stops ("Your materials. Your learning. Your progress."), styled two-tone as in the artboard. FAQ "Is Edukate free?" left out until the client confirms pricing (no unsupported claims). About/Privacy/Terms pages added with honest draft text marked "to be confirmed". Lighthouse ≥90 NOT yet measured — Lighthouse couldn't be downloaded in this session; QA must run it.
- 2026-11-28: T1.2 — email confirmation is ON in Supabase, so sign-up shows "Check your email"; the link lands on /auth/callback → /onboarding. BEFORE LAUNCH: (1) set up custom SMTP in Supabase (built-in email is rate-limited and may only reach team members); (2) in Supabase Auth → URL Configuration, set Site URL + redirect URLs to the Vercel domain. Successful sign-up is not covered by automated tests (it would send real emails) — QA must test it with a real inbox.
- 2026-11-28: T1.4 — "Open email app" button from the artboard left out (the web cannot open a mail inbox reliably); replaced by a 60s resend cooldown. Reset ends the recovery session and sends the student to log in with the new password. Link expiry/one-time use is enforced by Supabase (default 1h); the recovery-email arrival itself needs a real inbox in QA.
- 2026-11-28: T1.5 — onboarding moved to its own route group (no bottom nav, as in the artboard); still auth-protected. Steps 1 and 3 built from shared parts (not designed). "Skip for now" also marks onboarded so students are never bounced back. E2E now runs with workers=1 (shared test account).
- 2026-11-28: T1.6 — dashboard shows only real data. Left out until their features exist: exam countdown, focus timer, flashcards-due card, scan + voice buttons, weekly-goal gauge (gauge instead shows % of started materials completed). Course URLs use the code without spaces (/courses/CHM101). Placeholder course/material pages until T2.2/T2.3.
- 2026-11-28: T0.4 — motion tokens + shared Button/Toggle/Tabs/Chip/CountUp/Skeleton shimmer/LogoLoader; nav pill slides (layoutId); retrofitted motion to S01–S06 (hero entrance, phone chat plays, FAQ height + rotating +, field focus glow, error slide + shake, tick draws, step bar fill, course stagger, dashboard gauge sweep + count-ups, card lift). Not done yet: "Create account → ✓ morph", logo-bar fill on auth success, pull-to-refresh, toast motion is sonner’s built-in (slide+fade, 3 s). Dep: motion (Framer Motion, required by docs/MOTION.md).
- 2026-11-28: T1.7 — migration 0001b adds the public `avatars` bucket (JPEG/PNG/WebP ≤2 MB enforced by the bucket; writes only to own folder). Profile rows "Weekly goal", "Exam dates" and the "Focus time" stat left out until A5/A6/A9 exist; third stat shows real course count. Fixed: React 19 resets uncontrolled fields after a server action — password fields that must survive an error are now controlled.
- 2026-11-28: T2.1 BLOCKED — Supabase connector started returning "You do not have permission" for every call (even reads) after the session restart. Migration 0001c_library_search.sql is written but NOT applied. Re-authorise the Supabase connector (or apply 0001c in the SQL editor), then continue T2.1.
- 2026-11-28: Starter v4 merged — admin panel spec (docs/spec/s26-admin-panel.md) and tickets T2.6–T2.9, T5.6, T5.7. Canvas re-synced: 8 admin artboards + Motion board added to docs/design; the 26 student-app artboards are unchanged.
- 2026-11-28: Supabase project moved to the client's organisation (same ref, URL and keys); connector re-authorised. T2.1 unblocked.
- 2026-11-28: T2.1 — search via Postgres function `search_materials` (migrations 0001c + 0001d): full-text + course-code without spaces + strict trigram similarity (typos OK, multi-word queries must mostly match). All state in the URL (q, dept, level, sem, course, type, session, sort, n) so Back restores it. Load more in steps of 20, capped at 100. No `loading.tsx` for /library: it made same-page navigations hang in Next 15.5 — results dim while loading instead.
- 2026-11-28: FOUNDER DECISIONS — Cloudflare: keep old resources (Workers edukate-uil, physci-hub-api; R2 physci-materials; D1 physci-db) untouched for now. File storage moves to **Cloudflare R2** for materials AND avatars (new bucket, signed URLs from our server; Supabase keeps auth/DB/RLS). Do this in T2.4 Upload, and move the T1.7 avatar upload from Supabase Storage to R2 then. Hosting: **Vercel**, with edukate-uil.com DNS on Cloudflare. Needs an R2 API token (S3 access key) — ask via secure form when starting T2.4.
- 2026-11-29: T2.2 — course page at /courses/<CODE> (no spaces, case-insensitive). Search + type tabs filter on the page; categories only when non-empty; In-my-courses toggle (optimistic, toast). Left out until built: exam countdown row (A9), Download button (comes with R2 storage in T2.3/T2.4). Founder asked to delete the client-created Supabase project "Edukate-Uil" (vusghdvjlqpbifbwiqkb) — the connector can't delete projects; founder to do it in the dashboard.
- 2026-11-29: Cloudflare R2 set up — new private bucket `edukate-materials` (WEUR) with CORS for localhost:3000 + edukate-uil.com; account API token "edukate-app-r2" scoped to that bucket only (object read/write). Keys are in .env.local (gitignored) as R2_*; ADD THE SAME R2_* VARS IN VERCEL. Old Cloudflare resources untouched.
- 2026-11-29: T2.3 — viewer (react-pdf + pdfjs-dist, one page rendered at a time; zoom 75–250 %, page input, arrows/keys, full screen), last page saved (debounced) and resumed. Files served only through /api/materials/:id/file → RLS check → 10-min signed R2 URL (download also needs download_allowed). Mark completed, one useful vote per student (PK), report dialog, share (native share / copy). Contributor shows first name only via `material_contributor()` (migration 0001e). Summarise/Flashcards/Quiz/Ask link to /buhari?material=… (Sprint 3). Deps: react-pdf + pdfjs-dist (stack's chosen viewer), aws4fetch (tiny S3 signer for R2).
- 2026-11-29: T2.4 — 5-step upload: file goes straight to R2 (uploads/<uid>/<uuid>.pdf) via a 5-min signed PUT with live progress, cancel/replace; course picks fill dept/level/semester; exact duplicates (SHA-256) blocked via `material_by_hash()` (migration 0001f) + unique index; similar titles warn with % match and allow continue; server re-checks size, %PDF- signature and its own hash before inserting a `pending` row; offline/failed submit keeps all details. Not yet: orphaned R2 files from abandoned uploads (add a cleanup job), avatars still on Supabase Storage (move to R2 later), reviewers can't act until T2.7.
- 2026-11-29: Founder asked to delete old Cloudflare resources — deleted Workers edukate-uil + physci-hub-api, D1 physci-db, R2 physci-materials (was empty). Kept: zone edukate-uil.com, R2 edukate-materials.
- 2026-11-29: T2.5 — My uploads: own uploads only, status tabs, reviewer feedback/rejection reason, approved → material link, pending clearly marked not public, edit + resubmit (pending/needs_correction only, enforced by RLS).
- 2026-11-29: T2.6 — /admin shell: server-side staff guard in app/admin/layout.tsx (students see a 403 "Access denied" with link to /dashboard; signed-out → /login?next=), middleware protects /admin, sidebar lists A-01..A-08 (unbuilt ones show a "Coming soon" empty state; /admin redirects to the review queue until A-01 exists). Migration 0003a adds `audit_log` (staff select/insert-as-self, append-only) and `notifications` (own select, read_at-only update, staff insert). Left out: audit-log viewer, admin-only gating of audit visibility, dark/tablet polish beyond a stacked top nav under 768px.
- 2026-11-29: T2.7 — /admin/review: queue (pending, resubmitted, duplicates tabs; oldest first), PDF preview (existing viewer, read-only so no progress rows), editable title/course/type/session, similar-title duplicates via find_similar_materials, Approve (+Verified) / Request correction / Reject with required note, keys A/C/R/J/K. Decisions run in one transaction through SQL `review_material()` (updates material, writes audit row, notifies the uploader) after a server-side staff re-check. Library sees approvals immediately. Left out: level/semester editing (derived from the course), side-by-side duplicate compare, notification UI for students (T5.1), undo. E2E fixtures are SQL-created "[E2E-ADMIN]" materials; the spec skips itself when they are absent.
- 2026-11-29: T5.3 — /feedback: 6 categories (spec), details (5–2000 chars, Zod client+server), optional related material via ?material=<id> (prefilled card, removable), confirmation panel, 10/hour spam guard. Migration 0004a: `feedback`, `user_settings`, `deletion_requests` (RLS own-row; staff read feedback + deletion requests). Left out: screenshot attachment (spec says "if supported"; R2 upload not built for feedback), in-form material search picker, student edit/delete of feedback (immutable once sent). Existing material-page report dialog (material_reports) kept. E2E rows tagged "[E2E]"; students cannot delete feedback, so clean with SQL.
- 2026-11-29: T5.4 — /settings: notification toggles (upload updates, new materials, exam, flashcards, daily; saved per change to `user_settings`, optimistic with revert; not-yet-live ones tagged "Soon"), account info (read-only, links to edit profile), change password, privacy summary + /privacy, send feedback, log out with confirm, account deletion as a typed-confirm REQUEST (`deletion_requests`, cancellable; nothing deleted). Left out: study goals, focus length, Buhari default mode, read-aloud, daily reminder time (features A5/A6/A2 not built; columns weekly_goal/focus_minutes/buhari_mode exist in user_settings for later), dark mode (not in design). Notifications are preferences only; delivery comes with T5.1.
- 2026-11-29: T5.1 — /notifications: newest first, Today/Earlier, unread styling + count, tap marks read (own rows only, RLS read_at-only update) and opens link, Mark all as read, loading/empty/error states (client-loaded, no loading.tsx), header bell shows an unread dot (count from student layout; sr-only via aria-label). Generic icon map per type (unknown -> bell); no tabs (not in design). Left out: reminder/exam/community/new-material sources (none exist yet, no fake rows), push/email, dedupe beyond one row per review decision. E2E fixtures are SQL-created "[E2E-N]" rows; spec skips when absent.
- 2026-11-29: T2.8 — /admin/courses (admin-only, re-checked in every server action; moderators see a notice). Migration 0005a: courses/departments `archived_at` (archived hidden from onboarding, profile courses, upload + library pickers; materials stay reachable), normalised unique indexes (code ignoring case/spaces, dept name), admin-only write policies (replaced staff-wide), `is_admin()`, `exams` table (student_id null = official; RLS own-row + admin official). CSV import only (no XLSX — avoids a new dependency): preview with per-row errors, server re-validates, only valid rows saved. Exam dates entered as Africa/Lagos (UTC+1). Audit log on every write.
- 2026-11-29: FOUNDER DECISION — Buhari AI: streaming + stored results + provider fallback chain (NVIDIA free Nemotron 3 Ultra → Mistral Large 4 → Hugging Face → optional cheap paid safety net with spend cap). Quick grounding test: Nemotron + Mistral cited pages and refused off-material questions in 2–4 s; Kimi too slow (45–60 s), excluded. Before launch: check NVIDIA free-tier production terms; get own NVIDIA key (build.nvidia.com); compare current Haiku vs Gemini Flash prices for the safety net.
- 2026-11-29: T2.9 — /admin/library: all materials (staff), search/course/type/status/verified filters, 20 per page; edit metadata, Verified + Download toggles, replace file (re-validated, same row, old R2 object deleted), soft delete (admin only; migration 0007a adds deleted_at/deleted_by, mat_read hides deleted rows from non-staff, search_materials + material_by_hash skip them), staff upload at /admin/library/upload reuses the wizard and submitMaterial sets `approved` when the server-read role is staff. Every write is a server action re-checking staff and writing audit_log. NOTE: R2 CORS only allows localhost:3000, so browser upload e2e must run on port 3000.
- 2026-11-29: T3.0 — ingestion built. Migration 0002a: `material_chunks` (halfvec(2048) + HNSW; NVIDIA nemotron-3.5-embed-1b returns 2048 dims, over the 2000 limit of `vector` indexes), `materials.ingest_status/ingest_error/ingested_at`, staff-only SECURITY DEFINER `replace_material_chunks` / `set_ingest_status` (no service-role key in the app), invoker `match_chunks(material, query, k)` scoped to ONE material. `lib/ai/` = plain-fetch NVIDIA provider (embed 20 s, chat first-token 8 s, model fallback from AI_CHAT_MODELS: nemotron-3-ultra-550b-a55b → mistral-large-4-1t-a52b), chunker (~800 tok, page-tagged, no cross-page), ingest. Runs via `after()` on approve + staff upload; admin `reindexMaterial` / `reindexPending` actions + POST /api/admin/reindex backfill. Integration test `pnpm test:int` passed against real NVIDIA. Left: no OCR (scanned → unsupported), no Re-index button in admin UI yet, replace-file in /admin/library does not re-trigger ingestion, NVIDIA_API_KEY must be set in Vercel, chat streaming path not exercised until T3.1.
- 2026-11-29: T3.4 + A4 — /flashcards/<materialId>. Deck generated once per material by Buhari from its chunks (Zod-validated JSON, page snapped to a real chunk page, 1 retry), stored in `flashcards` and shared; seeding via SECURITY DEFINER `save_flashcards` only when the deck is empty, replacing is staff-only. Per-student SM-2 in `flashcard_reviews` (Again = 10 min and requeued in the same session). Due = never reviewed or due_at <= now; dashboard shows "N flashcards due today". Migration 0009a (also quiz tables). Not yet live-tested against the real model.
- 2026-11-29: T3.5 — /quiz/<materialId> (Short 5 / Standard 10, random from a 10-question pool) and /quiz/<materialId>/results/<attemptId>. Scored server-side from the stored key (key not sent to the browser before submit); each submit = a separate quiz_attempts row (own rows only). Dashboard Quizzes taken / Avg. score now real. Material page honours ?page=N. The /buhari?mode=flashcards|quiz links should redirect to /flashcards/<id> and /quiz/<id>.
- 2026-11-29: T3.2 — /buhari/materials/[id]?tab=summary (/buhari?material=&mode= redirects there). Standard + Simpler summaries generated once per material from its own chunks, stored in `ai_summaries` (migration 0008a; written only via `save_ai_summary()` RPC, first writer wins, all read the row). Page chips link to /materials/<id>?page=N (viewer reads ?page=). Not-ready states: processing / unsupported / failed (staff-only Retry). Left: "Exam focus" variant; Flashcards/Quiz buttons link to /my-learning until those screens exist. Fix: pdf.js worker path for the production server (ingest.ts + outputFileTracingIncludes).
- 2026-11-29: T3.3 + A1/A3 — Ask tab: POST /api/buhari/ask streams text (embed query, match_chunks for ONE material, prompt demands "(p. N)" and the exact refusal). `chat_sessions`/`chat_messages` (own rows, RLS); latest session reloads, "New chat" is explicit, material name always shown, Change goes to /library. Guide me (hint / Next hint / Show answer); chips Summarise, Simplify, Key points, Flashcards/Quiz links (Save note not built). 50 questions per rolling 24 h enforced server-side. All models fail: "Buhari is busy" + Retry. Left: Simplify/Key points ask a chat question rather than saving a result.
- 2026-11-29: Merged Buhari summary/ask (0008a) and flashcards/quiz (0009a). Security fix 0009b: quiz answer keys hidden from students (column grants), grading + saving via submit_quiz(), answers revealed only for own submitted attempt via quiz_answer_key(). Flashcards/Quiz buttons now link to /flashcards/<id> and /quiz/<id>. Dev note: this sandbox needs NODE_USE_ENV_PROXY=1 for server→NVIDIA calls.
- 2026-11-29: T3.1 — /buhari home: orb + headline, "Continue with" (material_progress), Recent chats (chat_sessions, one per material, link to ?tab=ask), debounced search_materials picker, Summary/Ask/Flashcards/Quiz tiles disabled until a material is chosen; copy says per-material, not a general chatbot; empty state; ?material=&mode= redirects kept. No schema change. Left: no suggested-prompt chips or general chat input by design.
- 2026-11-29: T4.2 — /quiz-history: own attempts newest first (course, material, mode, score, date) linking to results pages, client-state course filter, per-material best/latest/delta, last-10 sparkline, empty state. No schema change; RLS checked in e2e as a second account.
- 2026-11-29: T4.1 + A8 — /my-learning: stats (count-up), per-course bars (completed ÷ approved), continue list, revision list (due flashcards + missed quiz topics via quiz_attempt_answers.is_correct, no answer key needed + opened-not-finished), timeline. Migration 0011a `activity_events` (own-row RLS, insert-own/select-own only); events logged best-effort via features/activity/log.ts from recordProgress (first open), setCompleted, submitQuiz, rateCard (once/day/material), submitMaterial. upload_approved is allowed in the table but not written yet (staff cannot insert for another student under own-row RLS).
- 2026-11-29: T5.2 — /community: intro, focus areas + "two sessions per month", rules, "Join the community" -> NEXT_PUBLIC_COMMUNITY_URL (new tab, noopener). Env unset => honest "Community link coming soon" card, never a self-link. Left out of artboard: member counts/recent posts/session dates (no real data); "[WhatsApp/Telegram]" placeholder not shown. Needs the real URL set in env.
- 2026-11-29: T5.5 — shared StatusPage/AccessDenied (features/errors) used by /admin for students; app/not-found, (student)/not-found (keeps nav), app/error + global-error with retry + home link; no technical details. No offline page (spec doesn't ask).
- 2026-11-29: A5 + A6 + A9 — migration 0012a (focus_sessions own-row RLS, weekly_goal nullable = not set, activity type focus_completed, SECURITY DEFINER maybe_goal_reminder: once per Lagos day when behind pace floor(goal*isodow/7)). /exams (personal dates, Lagos 09:00), /focus (wall-clock timer in localStorage, 15/25/45, ?material=), goal card in /settings, dashboard exam + focus tiles, gauge = goal progress only when a goal is set. Gaps: no focus button inside the material viewer, no admin timetable UI, reminders not time-of-day configurable.
- 2026-11-29: T5.6 — /admin Overview (admin_overview() staff-only aggregate: stat cards, 14-day opens bar chart + table, top materials, recent activity), /admin/reports (admin_reports/resolve_report: note required, audit_log + reporter notification), /admin/students (admin_students exposes email via SECURITY DEFINER; no private study data; suspend via profiles.suspended_at enforced in middleware; set_user_role admin-only + audit; resend verification via anon auth.resend). Migration 0013a. Gaps: no Buhari answer flag yet (needs a flag column/table; A-08), 'Buhari questions' card links to the unbuilt /admin/buhari, edit/hide material lives in Library.
- 2026-11-29: T5.7 built (migration 0014a). Announcements: staff-only SECURITY DEFINER create/archive fan out to notifications; scheduled ones deliver lazily via deliver_due_announcements() when an admin or student loads the page (no cron). Buhari health shows aggregate counts only; fallback/error/not-in-material rates and AI cost are not logged so are shown as such; uncited answers is the only proxy. Re-index reuses lib/ai/ingest.ts via a staff-only server action.
