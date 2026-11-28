# Motion system — Edukate-UIl

Source rules: impeccable `animate` skill (motion explains state, confirms actions, carries one authored moment; exits faster than entrances; reduced-motion path always) + the frontend-design skill (one orchestrated moment beats scattered effects).
Live demos: design canvas → artboard **"Motion system"**.

## Motion thesis
- **Signature moment — Buhari thinking.** The lime orb breathes (rings scale 1→1.08, 1.6 s loop) while Buhari works, the spark rotates 90°, then the answer streams in word by word and page-citation chips pop in last. Buhari is the only thing in the app that "lives".
- **Continuity.** Things keep their place when you move: a material card grows into the viewer (shared element), the nav's dark pill slides to the new tab, tab pills slide under the label.
- **Feedback.** Every tap answers within 100 ms: press-scale, tick draws, numbers count, bars fill.
- **Calm by default.** No section fade-ups on scroll in the app, no bounce, no parallax. Lists stagger once, on first load only.

## Tokens (put in `tailwind.config` / CSS vars)
| Token | Value | Use |
|---|---|---|
| `--dur-instant` | 100 ms | press, toggle knob, checkbox |
| `--dur-fast` | 180 ms | hover, chip select, tab pill |
| `--dur-base` | 260 ms | card expand, sheet open, toast |
| `--dur-slow` | 420 ms | page/view transition, flashcard flip |
| `--dur-focal` | 700 ms | landing hero, quiz score ring |
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | arrivals (default) |
| `--ease-in` | `cubic-bezier(0.7, 0, 0.84, 0)` | exits (use ~70% of entrance time) |
| `--ease-inout` | `cubic-bezier(0.65, 0, 0.35, 1)` | sliding indicators, flips |
| `--stagger` | 40 ms per item, max 8 items | list first load |
Library: **Framer Motion** (`motion/react`) for layout/shared elements (`layoutId`), presence, and springs where a value is dragged; CSS for everything else. Springs only for drag/flick (flashcard swipe): `{ stiffness: 400, damping: 34 }` — no visible overshoot.

## Global micro-interactions
- **Buttons:** press → `scale(0.97)` 100 ms; release 180 ms ease-out. Lime buttons: inner highlight brightens on hover. Loading: label fades to a 3-dot pulse, width locked (no layout jump).
- **Cards/rows (links):** hover → child surface lifts 2 px + shadow deepens (parent never moves, per skill hover rule). Arrow ↗ in the circle nudges 2 px up-right.
- **Bottom pill nav:** active dark pill slides to the tapped tab (`layoutId="nav-pill"`, 300 ms inout); label fades in after 80 ms; icon does a 1-frame scale 0.9→1.
- **Segmented controls / tabs / sort toggles:** white pill slides under the label (`layoutId`), 220 ms.
- **Chips (filters):** select → background crossfades white→ink 160 ms, ✕ slides in from 4 px right. Remove → chip shrinks width + fades 160 ms, neighbours close the gap (layout).
- **Inputs:** focus ring grows from 0→4 px lime glow 160 ms. Error → red border + message slides down 6 px; field shakes 3× ±3 px (200 ms) on submit only. Password rule ticks draw (stroke-dashoffset) when met.
- **Toggles:** knob slides 180 ms, track colour crossfades; on → tiny lime glow pulse once.
- **Checkbox/course select:** box fills ink with a ticking stroke draw 220 ms; card border darkens.
- **Toasts:** slide up 12 px + fade 260 ms, auto-dismiss 3 s, exit 180 ms.
- **Skeletons:** soft shimmer sweep 1.4 s, mist→white→mist; content crossfades in (no pop).
- **Numbers:** stats and scores count up from 0 over 600 ms (ease-out) the first time they appear.
- **Progress bars/rings/gauge:** fill from 0 to value, 700 ms ease-out, after a 120 ms delay.
- **Pull to refresh (mobile):** Progress-E logo bars fill one by one as you pull; release → bars pulse while loading.

## Screen-by-screen
- **Landing:** focal entrance once — headline lines rise 16 px + fade with 80 ms stagger, CTAs follow, then phone mockup rises 40 px and the two floating cards drift in from the sides with −3°/+3° rotation (total ≤ 900 ms). Inside the phone, the chat plays: user bubble, Buhari thinking, answer streams. Nothing else animates on scroll except the feature bento cards fading in once. FAQ accordions: height via grid-rows 0fr→1fr 260 ms, + icon rotates 45° to ×.
- **Register / Login:** Login error banner slides down; Create account button morphs to spinner then ✓ before routing. Logo bars fill sequentially on the auth success screen.
- **Onboarding:** step bar segment fills on next; course cards stagger in; selected count in the CTA ticks up ("Continue with 3 courses").
- **Dashboard:** greeting fades; gauge sweeps to value; exam countdown number counts down from +3; focus tile play → icon morphs to pause and timer digits roll; "flashcards due" badge pops once if > 0.
- **Library:** typing in search → results crossfade (no flashing), result count rolls; filter sheet slides up 320 ms with backdrop blur fading in; "Load more" appends items with stagger.
- **Material viewer:** card → viewer shared-element expand (420 ms); page turn = horizontal slide 260 ms; zoom = scale around pinch point; focus timer pill pulses its dot every second (opacity only); "Mark as completed" → button fills lime left→right then ✓ draws + toast "Marked as completed".
- **Ask Buhari (signature):** send → user bubble flies from the composer into place (layout); Buhari orb avatar breathes while thinking; answer streams by word (30–40 ms/word, capped 2 s, then rest appears); citation chips pop (scale 0.9→1) last; Guide-me "Next hint" reveals the next card by expanding downward; voice mode: orb scales with mic amplitude, waveform bars follow audio.
- **Quiz:** option select → border animates in + ✓ draws; next question slides left 260 ms (previous exits right, faster); question-dot grid updates colour; submit confirm sheet slides up.
- **Quiz results:** ring sweeps 0→80% over 900 ms while 0→8 counts; headline fades after; correct/incorrect cards stagger; wrong answer row shakes once gently when revealed.
- **Flashcards:** tap → 3D flip on Y 420 ms (perspective 1000px); rate buttons → card flies off (Again: left/down, Easy: right/up) 300 ms while next card scales from 0.96→1; deck stack shadows shift up.
- **My Learning:** stat numbers count up; course bars fill staggered; activity timeline line draws downward then items fade in.
- **Upload:** file row progress bar fills live; duplicate warning card slides in with a soft amber flash; status chips on My uploads crossfade colours when status changes (realtime).
- **Notifications:** new item slides in at top; mark-all-read fades the green dots out in sequence.

## Reduced motion (`prefers-reduced-motion: reduce`)
Keep: opacity/colour changes, tick draws (instant), toasts (fade only), focus rings.
Remove: translate/scale/rotate, flips (crossfade instead), shared-element flights (crossfade), streaming text (show full answer), count-ups (show final value), orb breathing (static glow), shake (red border only).

## Performance budget
Animate only `transform`, `opacity`, `filter` (bounded), `clip-path`, `stroke-dashoffset`. Never animate width/height/top/left (use FLIP/`layout`). Max 1 looping animation on screen at a time (Buhari thinking OR focus timer dot), pause when tab hidden. Test on a low-end Android (e.g. Tecno/Infinix class) at 60 fps; if a screen drops frames, cut that effect first.

## Acceptance (add to Definition of Done)
- [ ] Every tappable control gives visible feedback within 100 ms
- [ ] Uses motion tokens only (no ad-hoc durations/easings)
- [ ] Reduced-motion path verified
- [ ] No layout jank (CLS) caused by animation
