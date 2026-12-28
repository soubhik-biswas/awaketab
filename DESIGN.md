# AwakeTab design system: Daylight

Status: **current design (v4, 28 December 2026).** Daylight replaces Glance. Product context is in `PRODUCT.md`; decisions and their reasons are in `docs/redesign/DECISIONS.md`; what each screen does is in `docs/05-frontend-spec.md`. The code is the reference for exact values: `apps/site/app/globals.css` for the site and `apps/extension/src/styles/tokens.css` for the extension.

Stack: Next.js 16 (App Router), Tailwind CSS 4, shadcn/ui and TypeScript in `apps/site`; `next-themes` with `light`, `dark`, `oled` and the system setting; fonts through `next/font/google`; CSS transitions, with Motion only for layout moves and things that leave the page; `lucide-react` icons.

## Overview

The screen is a wall. Window light falls on it, and the light is the time left. As time passes, shade follows from the left until the light has gone.

**The one thing to remember:** the light. It appears on the timer, the website opening, tiles, the popup and the mini clock, always from the same window: up and to the right.

Principles:

1. **Words first, light second.** The status words and sign carry the state. The light only repeats it, so nothing is lost without it.
2. **One main button.** Its label says what will happen: "Keep awake · 1 h".
3. **Say a problem once,** with one way to fix it.
4. **The clock is never covered.** Panels open beside it. Dialogs wait for decisions that cannot be undone.
5. **Quiet for hours.** Nothing moves between the 30-second steps. Nothing bounces, glows or pulses.

## Colors

- **Room:** `wall` is the page, `wall-hi` its brighter side, `sun` the light, `sheet` panels and reading pages, `well` sunken areas.
- **Ink:** `ink` for text, chosen controls and the focus ring. `ink-2` for second text. `edge` is the border of a control (3:1 or more). `line` divides content and is never the only edge of a control.
- **Main button:** `action`, `action-hover`, `action-press`, `action-edge`, `on-action`. Nothing else is ultramarine.
- **Signals:** `awake` means confirmed awake and nothing else. `paused` means paused or needs a tap. `blocked` means not awake, and also marks a button that deletes. `info` means information or no wake lock.

A signal colour goes on a sign, a line or an edge. The words beside it stay in `ink`. Success, a saved preset, a switch that is on and a chosen tile are never green.

Every text pair in the three themes meets 4.5:1 and every control edge and sign meets 3:1. Some signal colours look alike to colour-blind people, so a signal always comes with its sign and its words.

**Themes.** `next-themes` puts the class `light`, `dark` or `oled` on `<html>` and follows the system setting live. Do not use those three words as class names for anything else: they switch the theme of everything inside. Dark is a room at night with moonlight. OLED is pure black, has no shadows, shows the light as one thin line and outlines the main button.

| Token | Light | Dark | OLED |
|---|---|---|---|
| `wall` | `#C2C9D4` | `#12161D` | `#000000` |
| `wall-hi` | `#D5DAE2` | `#1A1F28` | `#000000` |
| `sun` | `#FDFAF2` | `#3A4659` | `#1B2330` |
| `sheet` | `#F7F8F9` | `#1B212A` | `#0A0C10` |
| `well` | `#E6E9ED` | `#10141A` | `#000000` |
| `ink` | `#11151C` | `#F0F3F8` | `#E4E8EF` |
| `ink-2` | `#39414E` | `#B7C0CD` | `#A7B0BE` |
| `on-ink` | `#F7F8F9` | `#12161D` | `#000000` |
| `line` | `#A9B1BD` | `#39424F` | `#232933` |
| `edge` | `#5F6978` | `#8993A2` | `#76808F` |
| `action` | `#2A3CCB` | `#9DACFF` | `#10153A` |
| `action-hover` | `#2231AB` | `#B3BEFF` | `#181F52` |
| `action-press` | `#1A268A` | `#8797F5` | `#0B0E29` |
| `action-edge` | `#2A3CCB` | `#9DACFF` | `#9DACFF` |
| `on-action` | `#FFFFFF` | `#0B1030` | `#D5DBFF` |
| `awake` | `#117A3B` | `#3DF58E` | `#3DF58E` |
| `paused` | `#8A5A00` | `#FFC53D` | `#FFC53D` |
| `blocked` | `#C21D3E` | `#FF6B81` | `#FF6B81` |
| `info` | `#00667F` | `#62D2F0` | `#62D2F0` |
| `scrim` | `rgba(17,21,28,.38)` | `rgba(0,0,0,.6)` | `rgba(0,0,0,.72)` |

The Tailwind names match the tokens (`bg-sheet`, `text-ink-2`, `border-edge`). The shadcn/ui names point at the same values. The clock faces draw with their own palette, not with these tokens.

## Typography

Hanken Grotesk for the whole interface, 400 to 700, from Google Fonts through `next/font`. The clock faces keep their own lettering. Code uses the device's monospaced typeface. Japanese, Chinese and Hindi use the device's own typeface, so nothing extra is downloaded.

- Tabular figures everywhere (`font-variant-numeric: tabular-nums`).
- `display` only on the ready screen. `title` for page headlines. `heading` for sections and the running status on desktop. `lead` for the short answer and the status on a phone.
- Smallest text is `caption`, 13 px, for tick labels, keys and phone tab words.
- Reading lines stop at 68 characters. Headlines use `text-wrap: balance`.
- Sentence case everywhere. No all-capital labels outside the clock faces.

| Class | Size | Line | Weight | Tracking |
|---|---|---|---|---|
| `type-display` | clamp(44px, 5.84vw, 84px) | 0.98 | 500 | -0.035em |
| `type-title` | clamp(32px, 2.92vw, 42px) | 1.1 | 600 | -0.028em |
| `type-heading` | 30px | 1.18 | 600 | -0.02em |
| `type-lead` | 23px | 1.42 | 500 | -0.01em |
| `type-subhead` | 19px | 1.35 | 600 | -0.005em |
| `type-body` | 17px | 1.55 | 400 | 0 |
| `type-small` | 15px | 1.45 | 400 | 0 |
| `type-caption` | 13px | 1.35 | 500 | 0.005em |

Times are full 12-hour in English (`11:42 AM`). German, Spanish, French and Portuguese show a 24-hour clock until the person turns on the 12-hour clock in Settings, which every language follows. Dates are written in full.

## Layout

| Screen | Side margin | Layout |
|---|---|---|
| Phone, under 600 | 20 | One column. Main actions at the bottom, tab bar below them |
| Tablet, 600 to 1199 | 40 | One column for the timer. Panels slide in from the side |
| Desktop, 1200 and up | 96 | 12 columns, 32 between, content up to 1248 |
| Wall, 1920 and up | 160 | Type and clock scale with the height of the screen |

Spacing uses `space-1` to `space-9` only. Inside a group 8 or 12, between groups 24 or 32, between sections 64 or 96. Controls are 44, 56 or 72 high. The smallest target is 44 by 44, except links inside a sentence.

Order from back to front: `--z-light`, `--z-clock`, `--z-controls`, `--z-message`, `--z-panel`, `--z-dialog`, `--z-toast`, `--z-tooltip`.

## Elevation

Every shadow falls down and to the left. `shade-1` for controls, `shade-2` for the main button, messages and menus, `shade-3` for panels and dialogs. OLED uses a thin line instead. Reading pages and the wall have no shadow. There is no blur behind panels.

## Shapes

`radius-key` 8 for handles and small keys, `radius-control` 12 for buttons and fields, `radius-panel` 18 for panels and tiles, `radius-sheet` 26 for the top corners of a phone sheet, `radius-round` for dots and switches only. Buttons are not pills.

## The light

One component, `WindowLight` in `apps/site/components/daylight/window-light.tsx`, `aria-hidden`, behind everything. Three numbers drive it:

| Variable | Means | Values |
|---|---|---|
| `--p` | Share of the session that has passed. The left edge of the light | 0 at the start, 1 at the end |
| `--slat` | How open the blinds are | .2 ready, .42 asking, .5 paused, 1 awake |
| `--glow` | Strength | .93 awake, .85 ready, .8 paused, .4 needs a tap, 0 blocked and not supported |

- Awake with no end: `--p` stays 0 and the clock counts up.
- Move `--p` every 30 seconds, not every second. It is a `transform`, so the page is not laid out again. Stop while the tab is hidden.
- Blinds use a mask, which is repainted. Change `--slat` only when the state changes.
- A lit slat is never thinner than 2 real pixels. Below that some browsers drop part of the blinds.
- Text may stand on wall or sun: `ink` and `ink-2` pass on both.
- It is off on reading pages, in panels and forms, and by default in the embedded widget.

## Motion

| Moment | What moves | Time and easing | Reduced motion |
|---|---|---|---|
| Start | Blinds open and light runs to the left edge. Headline fades (`time-quick`). Clock moves to the middle (`time-light`) | `time-dawn`, `ease-light` | Changes at once |
| Time passes | Edge of the light and the line, every 30 seconds | `time-light`, `ease-light` | Steps once a minute, no slide |
| Time added | Light steps back left, end time changes, message rises 8 px | `time-light`, `ease-light` | Changes at once |
| Pause, resume | Blinds close halfway, or open | `time-dawn`, `ease-light` | Changes at once |
| End | Light leaves to the right and fades | `time-dusk`, `ease-light` | Fades in `time-quick` |
| Controls rest | After 5 seconds, controls and top bar fade. Status, clock and line stay | 400 ms, `ease-out` | The same fade |
| Panel | Slides 24 px from its side and fades in. A phone sheet rises | `time-panel`, `ease-out` | Fades in `time-quick` |
| Hover, choice, menu, tooltip | Colour or opacity | `time-quick`, `ease-out` | Colour only |
| Press | 1 px down and left, into the shadow | `time-press`, `ease-out` | Colour only |

Animate only `transform` and `opacity`, and colour on small controls. Controls never rest while focus is on one of them, while a panel or message is open, or when "Keep controls visible" is on.

Times are `--time-press` 120 ms, `--time-quick` 220 ms, `--time-panel` 380 ms, `--time-light` 1.2 s, `--time-dawn` 1.8 s and `--time-dusk` 4 s, as `duration-press`, `duration-quick` and so on. The two easings are `ease-out` and `ease-light`. The start animation waits until the browser has confirmed the lock. On the website nothing enters with an animation, nothing is tied to scrolling, and articles stay still.

## Icons and signs

- **Signs:** nine shapes for the nine states, in `apps/site/components/daylight/sign.tsx`. Each has its own outline and can be told apart in black and white at 16 px. They are not used for anything else. The inner cut-out takes the colour behind it through `--hole`.
- **Icons:** Lucide, 20 px in controls and 24 alone, line 1.75. Start, Pause and Stop are filled. No other icon family, and no emoji.
- **Mark:** ring and bead, unchanged. The bead takes the state colour on the timer and is grey in the website header.
- An icon has a word beside it. The exceptions are Close, More and the clear button in search, which have a name for screen readers and a tooltip.
- **Pictures:** lit objects in the porcelain and graphite of the clock faces, lit from up and right. No outlined drawings, stock photos or generated people.

## Components

| Component | Start from |
|---|---|
| Day line | shadcn Slider (Radix), Input, custom ticks |
| Button, chip, link | shadcn Button |
| Segments | shadcn Radio Group |
| Status line and sign | Custom |
| Message, short message | shadcn Alert, Sonner |
| Fields, search, select, note | shadcn Input, Native Select, Textarea, Field |
| Switch, checkbox, radio, slider | shadcn Switch, Checkbox, Radio Group, Slider |
| Top bar, phone tab bar, site header, footer, tabs | shadcn Navigation Menu, Tabs, Breadcrumb |
| Panel, sheet, dialog, menu, tooltip, search | shadcn Sheet, Drawer, Alert Dialog, Dropdown Menu, Tooltip, Command |
| Face tile, mood tile, rows, week | shadcn Radio Group, Item, custom bars |
| Table, code, note, steps, questions | shadcn Table, Accordion |
| Loading and empty | shadcn Skeleton, Empty |

## Vibes

A vibe changes the colour and weather of the window light. It still shows the time left. None contains the awake green. In OLED a vibe only colours the thin line. Vibes hold still under reduced motion, in a hidden tab and when the battery is low and unplugged.

## Do and don't

Do:

- Use the exact status words in `docs/00-conventions.md` §5.1.
- Show a choice with an `ink` fill and a tick.
- Keep the status in view when a panel or sheet is open.
- Say the end time next to any control that changes it.

Don't:

- Use green for success, selection or decoration.
- Use gradients on buttons or words, glass panels, or grids of identical cards.
- Put text on a clock face, or tint, crop or redraw one.
- Move anything while a session runs, other than the clock, the light and the line.
- Show advertising, locks or upgrade badges on the timer, mini clock, embedded widget or extension.
- Say that AwakeTab keeps Teams or Slack "active", works with the laptop lid closed, or gets around a work policy. It does not.
