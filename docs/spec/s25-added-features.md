# Screen add-ons — features added by the founder (2026-11-28)

These extend the v1 spec. Each item names the screen(s) it lives on and its acceptance criteria. Same Definition of Done applies.

## A1. "Guide me" mode (Buhari) — S14 Ask Buhari
- Mode pill in the composer: **Explain** (default) / **Guide me**.
- Guide me: Buhari gives one hint or leading question at a time and never states the final answer unless the student taps "Show answer".
- **Done when:** mode persists for the chat session; "Show answer" reveals it; hints still cite pages.

## A2. Voice mode (Buhari) — S12 Buhari home, S14
- Mic opens a full-screen voice view: lime orb, live waveform, pause/end; transcript saved into the chat.
- **Done when:** speech → text works on Chrome Android/iOS Safari; answer is read aloud; falls back to typing with a clear message if mic permission is denied.

## A3. Quick-action chips in chat — S14
- Chips above the composer: **Make flashcards**, **Quiz me**, **Save note**, **Simplify**, **Key points**.
- **Done when:** each chip acts on the current material (or the last answer for Save note) and opens the right screen/result.

## A4. Spaced-repetition flashcards — S15 Flashcards, S06 Dashboard, S17 My Learning
- After revealing a card, rate **Again / Hard / Good / Easy**; next review date computed (SM-2 style).
- Dashboard shows "N flashcards due today" with Review.
- **Done when:** ratings reschedule cards; due count is correct per student; Again cards reappear in the same session.

## A5. Focus timer — S06 Dashboard, S09 Material viewer
- 25-minute default (editable 15/25/45), start/pause/stop, optional link to the open material; completed sessions count toward weekly progress.
- **Done when:** timer survives navigation within the app; finished sessions are saved to activity.

## A6. Study goals & reminders — S23 Settings, S06 Dashboard
- Weekly goal (materials completed per week); dashboard gauge shows % of goal.
- Reminders: daily study time + exam reminders (in-app notification; push later).
- **Done when:** goal edits update the gauge; reminders create notifications at the chosen time.

## A7. Scan a page — S12 Buhari home, Dashboard quick row
- Camera/upload an image of a handout or past question → OCR → ask Buhari about it. Image stays private to the student.
- **Done when:** text extracted from a clear photo; Buhari answers about it; scans listed in My Learning. (Release 1.1 if OCR budget not approved.)

## A8. Activity feed — S17 My Learning
- Reverse-chronological feed: opened/completed materials, quiz results, focus sessions, flashcard reviews.
- **Done when:** entries are accurate, ordered, link to their source.

## A9. Exam countdown — S06 Dashboard, S08 Course page
- Student sets exam date per course (or admin publishes the timetable); dashboard shows the nearest exam in days.
- **Done when:** countdown is correct in Africa/Lagos time; no card shown when no dates set (empty state invites adding one).
