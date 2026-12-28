# 05 · Front-end specification — tokens, the tool, PWA, mini clock

Status: v3.0 · 2026-12-28 · Owner: Soubhik

**Purpose.** What a developer needs to build and change the AwakeTab web front end: the design tokens, the tool (structure, state, components, copy), layout and sizing, the session-state × UI matrix, keyboard and accessibility rules, the PWA and mini clock, URL parameters, theming, error states and the performance rules. The site is Next.js 16 (App Router) with Tailwind CSS 4 and shadcn/ui in `apps/site`, deployed as a Cloudflare Worker. Identifiers (states, keys, routes, shortcuts) are used exactly as defined in `00-conventions.md`.

**Sources.** The design is "Daylight": `DESIGN.md` (the design system) and `docs/redesign/DECISIONS.md` (the decisions, each with its reason). The code is the reference for exact values.

**Related docs.** `00-conventions.md` (identifiers) · `04-engine-spec.md` (lock state machine, `@awaketab/wake`, `@awaketab/core`) · `06-content-seo-spec.md` (pages around the tool) · `07-i18n.md` (languages, formatting) · `08-data-storage.md` (storage schemas) · `09-monetization-impl.md` (Pro).

---

## 1. Design tokens

`DESIGN.md` holds the full tables: colours for light, dark and OLED, type, spacing, corners, shadows, layers and motion. They are CSS custom properties in `apps/site/app/globals.css`, exposed to Tailwind through `@theme inline`, so a component writes `bg-sheet`, `text-ink-2`, `type-body` or `duration-panel` and never a raw value. The theme is a class on `<html>`: none or `light`, `dark`, `oled` (§11).

- **shadcn/ui.** Components in `apps/site/components/ui` read the shadcn names (`--background`, `--primary`, `--border`, `--ring` and the rest). Those names point at the Daylight colours, so there is no second palette. The `dark:` variant matches both `.dark` and `.oled`.
- **Clock faces** draw with their own palette in `apps/site/components/face/model.ts`, not with page tokens.
- **Type.** Hanken Grotesk through `next/font/google` (`apps/site/app/fonts.ts`). Japanese, Chinese and Hindi use the device's own fonts. Faces keep their own lettering, loaded with the face that needs it.
- **Icons** are `lucide-react`. The nine status signs are drawn in `apps/site/components/daylight/sign.tsx`, each with a shape of its own.
- **The light** is one component, `WindowLight` in `apps/site/components/daylight/window-light.tsx`. Half-open blinds are kept inside a band beside the clock (`--veil-top`, `--veil-bottom`), so no slat runs through small text.

---

## 2. The tool — structure and state

The home page `/` is the tool: one screen-high frame, then the story. Code: `apps/site/components/tool` (UI), `apps/site/lib/tool` (state and helpers), `apps/site/lib/wake.ts` (the wake controller), `apps/site/components/face` (the 75 faces).

- **Session.** A typed reducer (`lib/tool/session.ts`) with the nine session states of `00-conventions.md` §5.1. `lib/wake.ts` owns the side effects: asking for the lock, the video fallback, the one-second tick, persistence in `at.v1.session`, statistics and other tabs. UI state is derived from the browser's answers, never from the tap.
- **Frame.** `Tool` measures its own box and lays out by its own width and height (§4). Until it has measured, on the server and in the first paint, it renders the ready screen as plain markup (`components/tool/shell.tsx`): the headline `<h1>`, the start button and the skip link's target are in the HTML.
- **Stores.** Settings (`at.v1.settings`), presets, moods, favourites, history and journey are small localStorage stores read defensively (`lib/tool/store.ts`); panel state is in memory (`lib/tool/ui.ts`).
- **Copy.** Every string comes from `apps/site/messages/<locale>.json`: `tool.glance.*` and `tool.daylight.*` for the tool, `face.name.*` for face names and `face.t.*` for the words inside a face, in all eight languages.

---

## 3. Components

### 3.1 Face

`<Face face theme state remain total nowSec size … />` draws any of the 75 faces on a 360 × 315 artboard scaled with one transform. The face does not clip to its box: a glow, a hand or a halo that reaches past the artboard is drawn whole. A reading of ten hours or more is eight characters, so it takes a smaller numeral size and stays inside its dial or card. `lblTop`, `lblEnd` and `lblCap` replace the words inside and under the face with translated ones; `needs` marks a session that needs a tap, which is drawn like paused (amber) but never called paused. Motion runs only while awake and stops under reduced motion. Details: `00-conventions.md` §13.31.

### 3.2 Status line

`components/tool/status-pill.tsx`. A sign and one line of words; the words, signs and colours are the table in `00-conventions.md` §5.1 and are a contract. The colour is on the sign only and the words stay in ink. It is a focus stop with its live region off, because the tool's announcer speaks each change. It never says "Awake" from a click, only from the browser's answer.

### 3.3 Length line and the start button

The ready screen only (`components/tool/set-controls.tsx`, `lib/tool/day-scale.ts`). A line that starts at Now and shows real clock times. Five lengths stand on it: 15 min, 30 min, 1 hour (default), 2 hours, No end. The handle can be dragged or moved with the arrow keys, 5 minutes at a time, and a field takes a time or a length in words ("11:30 AM", "1 h 25 min"). The start button reads "Keep awake · 1 h" ("Starting…" at the same width while the browser is asked), with "Ends at 12:23 PM · no install, no account" beside it and "tomorrow" when the end is past midnight.

### 3.4 Controls while a session runs

`components/tool/dock.tsx`. Pause and Stop in the middle, +5 min, +15 min and +1 hour on one side, and Face, Mini clock and Fullscreen on the other (each only where the browser has it). Paused shows Resume. Blocked shows "See the fix" and unsupported "Use video". After 5 seconds with no input the controls fade out and any input brings them back; they never rest while one of them has focus, while a panel is open, or with "Keep controls visible" on.

### 3.5 Messages

One message at a time, in the page and not over it: another tab holds the lock ("Take over"), offline, a new version ("Reload"), and, at the first Time's up, "How did it go?". A state that already says what is wrong in the status line does not get a second message.

### 3.6 Short message

`ShortMessage` in `components/tool/overlays.tsx`. "15 minutes added · now until 12:41 PM" and "Stopped", both with Undo, for 5 seconds; pointing at it or focusing it keeps it. `Ctrl` or `⌘` `Z` does the same as Undo while it shows.

### 3.7 Panels

A side panel from 600 px, a sheet above the tab bar on a phone (`components/tool/layout.ts`: 400 px wide under 1200, 460 from 1200, 780 for the faces gallery). The clock moves into the room that is left and is never covered. A dialog appears only for something that cannot be undone, such as Clear history.

- **Mood** has four tabs: Moods (a face, a background and a sound set together), Face, Vibe and Sound. Links that open the old Faces and Vibes panels open the matching tab.
- **Recents** holds this week, presets and history.
- **Settings** opens with the common ones (theme, chime at the end, Keep controls visible, Mini clock when you leave), then the groups Clock and time, Look and sound, Language, Sharing and privacy, and Help. A search field finds a setting by its words. "One-key shortcuts" is a switch, on by default (stored as `oneKeys`).
- **The 12-hour switch.** Every language follows it. Until the person touches it (`clockSet` is false, stored as `ambient.clock24h: null`), the clock follows the language: 12-hour in English, Japanese, Chinese and Hindi, 24-hour in German, Spanish, French and Portuguese (`apps/site/lib/clock-format.ts`). Once chosen, the choice wins in every language. On the 12-hour dial Japanese writes 午前 / 午後, Chinese 上午 / 下午, and Hindi names four parts of the day: सुबह from 4:00, दोपहर from 12:00, शाम from 16:00 and रात from 20:00.
- **Help** shows the real reason, when it was checked and numbered steps only while the session is blocked. With the lock held, or nothing asked yet, it says nothing is wrong.

### 3.8 Search and commands

`⌘K` / `Ctrl K`, cmdk (`components/tool/palette.tsx`). Commands for the current state first, then the places to go to. It also understands a time or a length ("5:30 PM", "90 min"). Each command shows its key when it has one.

---

## 4. Layout and sizing

All sizes are container queries in `apps/site/components/tool/glance.css`, on the tool's own box, so they also hold in a small window and in fullscreen.

| Room | Ready | Running |
|---|---|---|
| Phone, under 600 | One column, the start button above the tab bar | The clock, the line, then the controls in thumb reach |
| Tablet, 600 to 1199 | One column | The same, with panels at the side |
| Desktop, 1200 and up | Words and button beside the clock, the length line under both | The clock in the middle, the controls in one row |
| Low, height up to 480 and at least 520 wide | No top bar; the clock stands beside the controls | The same |

The clock is one element in both screens, so a start moves it instead of drawing a new one, and it can be interrupted at any point without a jump. The frame is one small-viewport height on the home page, so mobile browser bars never cover it.

---

## 5. Keyboard map and focus

The keys are those of `00-conventions.md` §5.3.

| Key | Action |
|---|---|
| `Space` | Start, pause or resume (on the stage or the pill; on a button it presses the button) |
| `Enter` | Start, on the ready screen |
| `←` `→` | 5 minutes shorter or longer, on the ready screen |
| `+` `−` | Add or take off 5 minutes |
| `Ctrl` or `⌘` `Z` | Undo the last stop or added time, while its message shows |
| `F` · `V` · `R` · `,` | Mood on its Face tab · on its Vibe tab · Recents · Settings |
| `Shift+F` | Fullscreen, where the browser has it |
| `⌘K` / `Ctrl K` | Command palette, from anywhere on the page |
| `?` | Command palette |
| `Esc` | Close the open panel |

Single keys act only with focus inside the tool, no panel open and nothing being typed, and a switch in Settings turns them off. Closing a panel returns focus to the button that opened it. While the controls rest they are `inert`; focus that was on one moves to the stage, so the keys keep working.

---

## 6. State → UI matrix

| Session state | Status line | Clock | Main button | Light | Tab title |
|---|---|---|---|---|---|
| `idle` | Not keeping awake | idle, the chosen length | Keep awake | blinds nearly shut | the page title |
| `starting` | Asking the browser… | grey, not counting | Starting… | blinds a little open, line dashed | the page title |
| `running` | Awake · until {time} | counting down | Pause | open, moving every 30 s | "59:12 left · AwakeTab" |
| `fallback` | Awake via video · until {time} | the fallback drawing, counting down | Pause | as running | as running |
| `paused` | Paused · {dur} left | amber, frozen | Resume | blinds halfway | "Paused · AwakeTab" |
| `needsyou` | Tap to resume · tab was hidden | amber, "not awake", still counting down | Resume | dimmed | "Not awake · AwakeTab" |
| `blocked` | Not awake · {reason} | red, "not counting down" | See the fix | off | "Not awake · AwakeTab" |
| `unsupported` | No wake lock in this browser | unsupported | Use video | off | the page title |
| `ended` | Time’s up · it slept at {time} | time's up | Start again | leaves to the right | "Time’s up · AwakeTab" |

With no end, running reads "Awake · until you stop" and the face counts up; paused reads "Paused · no end". The countdown freezes only in `paused`. In `needsyou` it runs on to the same end time, and the session ends normally if that time passes while the tab is hidden. After a reload a running session comes back as `needsyou` and asks for the lock again by itself; it shows `running` again with no tap where the browser allows it. History's "This session" row shows "Awake" while awake and the time elapsed otherwise.

---

## 7. Accessibility (WCAG 2.2 AA)

- Text pairs at least 4.5:1, borders and icons 3:1; targets at least 44 px; a visible focus ring; text at least 13 px outside the clock faces.
- Status is always words, a sign of its own shape and a colour, never colour alone.
- `aria-live="polite"` announces session changes; a refusal is announced assertively.
- Single-key shortcuts follow §5, so they never fire while typing or outside the tool.
- `prefers-reduced-motion` stops every decorative loop; digits still tick.
- Forced colours: buttons keep an outline, the selected item is marked with the system highlight and the switch draws with system colours (`glance.css`).
- Times are full 12-hour in English ("11:42 AM"). German, Spanish, French and Portuguese show a 24-hour clock until the person turns on the 12-hour switch; Japanese, Chinese and Hindi use their own day words (§3.7). Dates are written in full.
- Without JavaScript the home page still shows the headline and a line saying the tool needs it.

---

## 8. PWA

`apps/site/app/manifest.ts` builds the web manifest (start `/?source=pwa`, shortcuts that open the tool with a preset and `autostart=1`). The service worker is `apps/site/worker/sw.ts`, registered in production only; it serves the offline page for an uncached navigation and keeps the home-screen widgets up to date. The tool keeps working offline: the timer runs and the banner says so.

---

## 9. Mini clock

Document Picture-in-Picture where the browser has it, a `/pip` popup otherwise (`apps/site/components/pip`). About 236 × 196 with the status, the clock and Pause and Stop, or a small one-line size; it asks before it stops. It holds its own wake lock while its window is open and closes when the session ends or stops. It reads the session through `apps/site/lib/surfaces/session.ts`, which follows the same state rules as the tool (§6).

---

## 10. URL parameters

Read once on arrival by `readToolQuery` (`apps/site/lib/tool/share.ts`), then taken off the address with `history.replaceState`, so a reload or a copied link never applies them again. A session restored after a reload keeps its own length and end time whatever the address says.

| Param | Effect | Validation |
|---|---|---|
| `preset=` | Sets the length | `p15` · `p30` · `p45` · `p60` · `p120` · `p240` · `pinf`, or `custom` with `minutes=` |
| `minutes=` | The length for `preset=custom` | a whole number, 1–10080 |
| `autostart=` | `1` starts straight away; `0` or absent opens the ready screen | exactly `1` or `0` |
| `until=HH-MM` | Starts a session that ends at that local time (tomorrow if it has passed) | `^\d{2}-\d{2}$` |
| `face=` | Chooses the face | one of the 75 ids |
| `vibe=` | Chooses the living background | `aurora` · `night` · `rain` · `sunset` · `lava` · `calm` |
| `chime=` | End chime on or off | `on` · `off` |
| `open=` | Opens a panel | `feedback` · `settings` · `faces` · `vibes` · `recents` · `language` · `pro` |

Routes: `/15m` → `p15`, `/30m` → `p30`, `/45m` → `p45`, `/1h` → `p60`, `/2h` → `p120`, `/4h` → `p240`, `/8h` → `preset=custom&minutes=480`; `/until/HH-MM` → `until=HH-MM`; `/s/{face}-{minutes}-{chime|quiet}` → `preset`, `face`, `chime` and `autostart=1` (or `autostart=0` for "Change it first"). Invalid values are ignored.

---

## 11. Theme

`next-themes` with the class strategy: `light`, `dark`, `oled`, or the system setting, followed live. The tool's Settings offers all four and stores the choice in both the library's `theme` key and `at.v1.settings.theme`; the footer offers System, Light and Dark. The footer follows the page theme. Theme changes are instant (no transition).

---

## 12. Error and empty states

- A refused lock: the red sign, the status words and Help, with the real reason (insecure page, page policy, a low unplugged battery, or "the browser said no").
- No Wake Lock API: the main button offers the silent video.
- Storage blocked (private windows): settings last for the visit; nothing fails.
- No presets: "No presets yet" with one action. No history: the section is empty under its note.
- Feedback that does not send says so inline and keeps the text.

---

## 13. Performance rules

- Budgets are in `00-conventions.md` §11.
- Every page is prerendered and served from the build's copy in the Worker's static assets (`apps/site/open-next.config.ts`). The first paint of `/` is that markup (§2); the working tool replaces it in the same box, so nothing shifts.
- Ring ships with the page; every other face is its own chunk, loaded the first time it is drawn. The sign-in client loads after the first paint. The week chart in Recents is plain SVG, with no chart library.
- One timer tick per second, aligned to the wall clock; no polling elsewhere. The light and the line move every 30 seconds by a transform, once a minute with reduced motion, and not at all in a hidden tab.

---

## 14. Acceptance criteria (selection)

- One tap starts a session; the pill reads "Awake" only after the browser confirms the lock.
- Hiding the tab and coming back returns to "Awake · until …" with no tap where the browser allows it, and the time left never freezes or jumps.
- A reload keeps the running session, whatever the address said when it started.
- Every state in §6 shows its own words, sign and colour in all eight languages.
- The clock and its controls fit inside the window at 1440 × 900, 1900 × 1060, 1194 × 834, 834 × 1194 and 390 × 844, with and without the controls.
