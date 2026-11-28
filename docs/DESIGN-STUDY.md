# Design study — Edukate-UIl

Primary reference: **Brainly Mobile App Redesign — Jahid Hasan** (dribbble.com/shots/27591331)
plus his related shots: AI Study Assistant (Ask / Scan / Solve), AI Study Buddy (chat + voice), EdTech AI Learning Platform (onboarding).
Secondary: **Studia — Orbix Studio** (dribbble.com/shots/27854364), used only for the single big progress gauge.

## Colour (designer's published palette → our use)
| Token | Hex | Use |
|---|---|---|
| bg | `#E7EEF2` | App background (cool mist), soft lime glow at top |
| sage-1 | `#BFCDB8` | Hairlines on green, inactive chip borders |
| sage-2 | `#A3BB86` | Muted green text / icons on lime |
| sage-3 | `#95B472` | Lime card borders |
| ink | `#1D211A` | Text, dark nav pill |
| lime | `#88EF44` | Buhari, primary button, send button, active accents |
| card | `#FFFFFF` | Cards (often 70–90% white over the mist) |
| grey text | `#8D958F` | Second line of two-tone headlines, captions |
Pastel icon tiles: lavender `#EEE8FB` / `#7C5CD6`, mint `#DFF3E3` / `#3E9A5C`, teal `#DDEFEF` / `#3D8C93`, peach `#FCE9DD` / `#E07A3F`.

## Type
- One geometric sans throughout (reference looks like Gilroy) → **Urbanist** (Google Fonts).
- Hero headlines ~38–42px, weight 500, tight tracking (-0.03em). **Two-tone:** key words ink 500, filler words grey 400 ("Need help / *studying* today?").
- Section titles 18px/600 ("Today's Tasks") with a quiet "View All" at 13px grey on the right.
- Card title 15px/600, subtitle 12–13px grey.

## Shape & space
- Screen padding 18–20px. Gaps 10–12px between cards.
- Card radius 22–24px; tile radius 20px; everything else full pills.
- Cards: white, 1px near-white border, very soft shadow. No heavy outlines.
- Lime promo card: gradient `#D8F8B8 → #A9EB6E`, 1px `#95B472`-ish border, inner white pill button.

## Components seen
- **Header:** avatar pill ("Hello, Tommy ⌄"), lime circle action, menu circle.
- **Quick actions row:** outlined white pill "Ask a Question" + 3 white circle icon buttons (bot, camera, mic).
- **Tool tiles (3-up):** white tile, pastel circle icon on top, label below; selected tile tinted sage.
- **List rows:** pastel icon circle · title + caption · outlined circular ↗ button.
- **AI screen:** small centred title pill ("AI Study Buddy" with sparkle), big glowing lime orb (rings of lime at 20%/40%), huge centred "How Can I Help You Today?", subject chips (white pills, tinted icon), composer card (white, lime-tinted border glow) with `+`, "Deep Think ⌄" pill, mic circle, lime send circle.
- **Chat:** user bubbles lime-tinted right-aligned with timestamp + avatar; assistant bubbles white left with small lime bot avatar.
- **Onboarding:** photo collage on top, lime badge, "Your Personal AI Study Companion", grey caption, full-width lime gradient "Get Started", grey "Sign in".
- **Bottom nav:** floating frosted pill; active item = dark ink pill with white circle icon + label; others = white circles with line icons.
- **Profile stats:** two-column stat cards with pastel icon circles; 3-up stat strip with dividers.
- **Icons:** rounded line icons, 1.5px stroke (Hugeicons-style) → we use **Hugeicons free**.

## Our own choices on top
- Buhari = the lime orb, everywhere. Lime is reserved for Buhari + primary actions only.
- Studia's single big progress gauge for the dashboard's main stat.
- No XP / Pro upsells (not in spec). Course codes instead of school subjects.

---

# Round 2 — wider Dribbble sweep (searches: "ai study app", "ai tutor app", "quiz flashcards app", "edtech landing page")

## Shots reviewed — what we take / what we ignore
| Shot | Take | Ignore |
|---|---|---|
| Brainly redesign + AI Study Buddy + Ask/Scan/Solve — Jahid Hasan | Whole visual language (palette, Urbanist-style type, pastel icon circles, pill nav, orb, composer, chat bubbles) | XP points, "Unlock Study Pro" upsells |
| AI Virtual Study Buddy — Gm Al Amin | Voice mode screen: glossy lime orb + waveform + pause | — (same family) |
| Studia — Orbix Studio | One big progress gauge as the dashboard hero stat | Serif + pastel peach blur (not our look) |
| Axiom AI tutor landing — TheRoom | Centred hero → real product dashboard directly under it as proof; "guides, not solves"; success-score gauge; activity feed ("Task completed", "Daily recap") | Kid/parent framing, blue mascot, pricing |
| EdTech landing (Nomics) — Bhautik Domadiya | Centred Urbanist headline, faint tiled grid background, phone rising out of a soft green glow | App-store badges (we're web-first) |
| Lumina AI education landing — Abu Talha | Page order: hero → feature grid → testimonials → FAQ accordion ("Confused? Let's clear the air") → green CTA band | Stock student photo, fake stats (300+ courses, 23k+), serif+yellow "AI" accent |
| AI Study Tutor — Uzzal | Chat quick actions above composer: "Quick notes", "Generate quiz"; Scan/Ask AI split tiles | Neon purple, glowing brain illustration, XP |
| Anki Mobile — Nikita Prokofyev | Spaced repetition: Again / Hard / Good / Easy; per-deck "Today 21/30 cards" | Emoji buttons, tilted mockups, saturated blue |
| EduCare settings — Sagor Shopon | Settings as 2-col rows: icon circle · title/caption · toggle or › ; "Study goals" and "Reminders" rows | Beige/yellow wash |
| Kite, F22 Labs, Toni Ilić, Orely | Orely: full-screen focus timer (Pomodoro) | Busy multi-colour quiz cards |

## Features we recommend adding (beyond the spec)
1. **Socratic / "Guide me" mode for Buhari** — hints step by step instead of giving the answer (Axiom). Toggle in the composer next to the mode pill.
2. **Buhari voice mode** — talk to Buhari about a material (Study Buddy voice screen).
3. **Chat quick actions** — "Make flashcards from this", "Quiz me on this", "Save as note" chips above the composer (Uzzal).
4. **Spaced-repetition flashcards** — Again/Hard/Good/Easy + daily due count per course (Anki).
5. **Focus timer** — Pomodoro session tied to a material, counts toward progress (Orely).
6. **Study goals + reminders** — weekly target (e.g. 5 materials) in Settings (EduCare).
7. **Scan a page** — snap a printed handout/past question and ask Buhari about it (Brainly/Uzzal). Later release.
8. **Activity feed on My Learning** — "Completed Lecture 4", "Quiz 8/10" (Axiom).
9. **Exam countdown** per course on the dashboard (our idea, from the "Last day of registration" card pattern).

## Landing page plan (web, desktop-first layout that stacks on mobile)
1. **Nav** — logo (lime orb + Edukate), Features · How it works · FAQ, Log in, lime "Get started" pill.
2. **Hero (Bhautik + Axiom)** — mist background, faint tiled grid, lime glow. Centred two-tone Urbanist headline "Your materials, *your learning*, your progress." One line of copy. Lime "Get started" + white "Explore the library". Quiet line: "Free for students of the Faculty of Physical Sciences, University of Ibadan." No fake stats.
3. **Product proof (Axiom)** — a phone in the centre showing Buhari answering about a real lecture with a page citation, flanked by two floating real-UI cards: Continue learning (progress ring) and Quiz result (8/10).
4. **Feature bento (Brainly cards)** — big lime Buhari card (chat snippet with "p. 15" citation) · Library card (search + filters) · Quiz card · Flashcards card (Again/Hard/Good/Easy) · Progress card (gauge).
5. **How it works** — 4 steps in a row (real sequence, numbers are justified).
6. **Why trust Buhari** — answers only from your material, cites pages, says when the source doesn't cover it. This is our differentiator.
7. **FAQ (Lumina)** — accordion: Is it free? Which courses? Can I upload materials? Is my data private? Does Buhari make things up?
8. **Community band** — lime gradient card, join button. **Footer** — About, Contact, Privacy, Terms, Community.
