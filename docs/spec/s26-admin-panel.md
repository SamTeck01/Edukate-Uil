# Admin panel (staff only) — v1

Route: `/admin/*`, desktop-first (≥1024px; usable on tablet). Roles: `moderator` (review, reports, library) and `admin` (everything, incl. roles and announcements). Students who open `/admin` get the 403 screen (S24). Same visual language as the app (Urbanist, mist/ink/lime, Hugeicons, white cards) with a left sidebar instead of the pill nav.
Design: canvas page **"Admin"**. Reference studied: Panze "Lumi" LMS admin (sidebar with count badges, stat cards, sortable tables, activity panel).

## A-01 Overview
- Stat cards: pending uploads, open reports, new students (7 days), Buhari questions (7 days) — each links to its list.
- Chart: materials opened per day (14 days). Top materials table. Recent activity (approvals, reports, signups).
- **Done when:** numbers match the database; every card links to the filtered list.

## A-02 Review queue
- List of `pending` and resubmitted uploads, oldest first, with course, uploader, date, duplicate flag.
- Detail: PDF preview beside editable metadata (title, course, type, level, semester, session), duplicate matches with % similarity.
- Actions: **Approve** (optionally mark Verified), **Request correction** (note required), **Reject** (reason required). Keyboard: A / C / R, J/K next/prev.
- **Done when:** status + reviewer + time saved; student gets a notification with the note/reason; approved item appears in the library instantly; actions are logged.

## A-03 Library management
- Table of all materials with search + filters (course, type, status, verified). Edit metadata, toggle Verified and Download allowed, replace file, delete (soft-delete, admin only).
- Staff upload: same form as students but goes straight to Approved.
- **Done when:** edits reflect in the student app immediately; deletes hide the material and keep an audit entry.

## A-04 Courses & departments
- Departments list; courses table (code, title, level, semester, material count). Add/edit/archive.
- **Bulk import** from CSV/XLSX (code, title, department, level, semester): preview with row errors before saving.
- Exam timetable per course (date/time) → powers student countdowns.
- **Done when:** import validates and reports bad rows; duplicate codes rejected; archived courses hidden from onboarding.

## A-05 Reports inbox
- Material reports and flagged Buhari answers (question, answer, cited pages, material). Filters: open/resolved, type.
- Actions: open material, edit/hide material, mark resolved (with note), message reporter (in-app notification).
- **Done when:** resolving notifies the reporter; Buhari flags store the full exchange for review.

## A-06 Students
- Search by name/email; filter by department/level. Profile view: academic info, joined date, uploads, report count. **No private study data** (no chats, no quiz answers).
- Actions: suspend/unsuspend, change role (admin only), resend verification.
- **Done when:** suspended users can’t sign in; role changes are admin-only and logged; RLS forbids moderators from reading private tables.

## A-07 Announcements
- Compose title + message, audience (everyone / department / level / course), send now or schedule. History list.
- **Done when:** recipients get an in-app notification; schedule fires at the set time (Africa/Lagos).

## A-08 Buhari health
- Questions per day, flagged-answer rate, “not in material” rate, top asked materials, AI cost this month vs budget.
- **Done when:** figures come from logged usage; cost alert when 80% of budget is reached.

## Security
- Every admin route checks role on the server (not just hidden links). Admin actions go through server actions using the user’s session + RLS `is_staff()`; service-role key only for jobs that need it.
- `audit_log` table: actor, action, target, before/after, time. Visible to admins.
