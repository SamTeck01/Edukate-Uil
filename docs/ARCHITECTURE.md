# Architecture — Edukate-UIl

## Stack
| Layer | Choice | Why |
|---|---|---|
| App | Next.js 15 App Router, TypeScript strict | SSR for fast first load on mobile data; server actions for forms |
| UI | Tailwind + shadcn/ui, lucide icons | Accessible primitives, consistent design |
| Auth | Supabase Auth (email + password, email verification, password reset) | Covers screens 02–04 out of the box |
| DB | Supabase Postgres + Row Level Security | Per-student data isolation (global security criteria) |
| Files | **Cloudflare R2** (decided 2026-11-28): materials + avatars, uploaded/downloaded via short-lived signed URLs issued by our server after a Supabase permission check | No egress fees for large PDFs; access rules stay in Postgres/RLS |
| Search | Postgres full-text (`tsvector`) + `pg_trgm` | Case-insensitive + spelling-tolerant library search |
| AI | Vercel AI SDK with a **provider fallback chain** (decided 2026-11-29): NVIDIA free (Nemotron 3 Ultra → Mistral Large 4) → Hugging Face → optional cheap paid safety net (Claude Haiku 5.5 or Gemini Flash, with a monthly spend cap). Embeddings: NVIDIA Nemotron 3.5 Embed into `pgvector`. Always stream; summaries/flashcards/quizzes generated once per material and stored; per-provider timeout (first token ≤ 8 s) then next provider; friendly "Buhari is busy" + retry if all fail | Free to start, no single provider can take Buhari down, quality kept |
| Viewer | react-pdf (pdf.js), lazy page rendering | Large PDFs must not freeze the UI |
| Tests | Vitest (unit), Playwright (e2e at mobile viewport) | |
| Hosting | Vercel (app) + Supabase (auth/DB) + Cloudflare (DNS for edukate-uil.com, R2 storage) | |

## Folder structure
```
app/
  (public)/            landing, about, privacy, terms
  (auth)/              register, login, forgot-password, reset-password
  (student)/           layout with bottom nav — requires auth
    onboarding/ dashboard/ library/ courses/[code]/ materials/[id]/
    upload/ my-uploads/ buhari/ my-learning/ quiz-history/
    profile/ notifications/ community/ feedback/ settings/
  api/                 route handlers (AI streaming, webhooks)
components/ui/         shadcn primitives + shared states (Skeleton, EmptyState, ErrorState)
features/<feature>/    components, server actions, queries, schemas per feature
lib/supabase/          server + browser clients, middleware
lib/ai/                Buhari prompts, chunking, retrieval
supabase/migrations/   SQL migrations
docs/                  spec, tickets, this file
```

## Data model (summary — see `supabase/migrations/`)
- `departments`, `courses` (code, title, department, level, semester)
- `profiles` (1:1 with auth.users — name, department, level, avatar, role, onboarded)
- `student_courses` (student ↔ course selections)
- `materials` (metadata, file path, `file_hash` for exact-duplicate detection, status: pending/approved/rejected/needs_correction, review feedback, search vector)
- `material_votes` (one "useful" per student per material — unique constraint)
- `material_reports`
- `material_progress` (opened / in_progress / completed, last_accessed, last_page)
- Priority 3+ (added in later migrations): `material_chunks` (pgvector), `ai_summaries`, `chat_sessions`/`chat_messages`, `flashcard_sets`/`flashcards`, `quizzes`/`quiz_questions`/`quiz_attempts`, `revision_items`, `notifications`, `feedback`, `user_settings`

- Added-feature tables (migration 0003): `flashcard_reviews` (card_id, student_id, ease, interval_days, due_at, last_rating), `focus_sessions` (student_id, material_id?, started_at, minutes, completed), `study_goals` (student_id, weekly_materials, reminder_time), `exams` (course_id, student_id?, exam_at), `scans` (student_id, image_path, ocr_text), `activity_events` (student_id, type, ref_id, created_at) — all RLS own-row only.

## Key decisions
- **Duplicate detection:** exact = SHA-256 of file bytes (`file_hash`, unique among non-rejected materials). Likely = trigram similarity on title within same course + same type (later: embedding similarity). Likely duplicates warn, never auto-reject.
- **Pending materials are never public:** RLS shows students only `approved` materials, plus their own uploads in any status.
- **Usefulness:** `material_votes` primary key (material_id, student_id) prevents inflation.
- **Roles:** `profiles.role` ∈ student | moderator | admin. Students cannot change their role (enforced by trigger/RLS). Admin UI is out of scope for v1 student screens but approvals need a minimal moderator page or SQL until then.
- **Buhari grounding:** on approval, extract PDF text per page → chunk (~800 tokens, page-tagged) → embed. Chat retrieves top-k chunks from the *selected material only*, prompt requires citing pages and refusing unsupported answers.
- **Library state preservation:** search + filters live in URL query params, so "back" restores them.

## Environment variables
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=      # server only
AI_PROVIDER_API_KEY=            # server only (Priority 3)
NEXT_PUBLIC_COMMUNITY_URL=      # e.g. WhatsApp/Telegram link
```

## Open questions for the client
1. Exact list of departments, courses (codes/titles/levels/semesters) to seed?
2. Supported upload types and max size (proposal: PDF only, 25 MB for v1)?
3. Who approves uploads in v1, and do they need an admin UI now?
4. Community link: WhatsApp, Telegram, or Discord?
5. Email verification required before access, or optional?
6. Which LLM provider/budget for Buhari?
