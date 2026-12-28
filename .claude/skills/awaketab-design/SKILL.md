---
name: awaketab-design
description: Use for any AwakeTab UI or UX work (tool page, clock faces, states, settings, content pages, /pro, extension popup, embed). Applies the "Daylight" design system from DESIGN.md and the product rules from PRODUCT.md.
---

# AwakeTab design skill

Before designing or changing any user-facing UI in this repo:

1. Read `DESIGN.md` (the Daylight design system), then `PRODUCT.md`, `docs/redesign/DECISIONS.md` and the part of `docs/05-frontend-spec.md` you touch. `docs/plan/glance/` is the earlier design and is kept for the clock faces only.
2. Build in `apps/site` (Next.js 16, Tailwind 4, shadcn/ui, Motion; library-first); the extension is `apps/extension`. Pro and sign-in ship switched off (`NEXT_PUBLIC_PRO_ENABLED`, see `docs/plan/PREMIUM-LAUNCH.md`).
3. Check the contracts in `CLAUDE.md`. Never change the status words in `docs/00-conventions.md` §5.1. Keep the `at.v1.*` storage keys, the routes and the ad rules.
4. Design every screen for phone, tablet and desktop, in light, dark and OLED, with the system setting followed live.

## Non-negotiables

- **The light is the time left.** It repeats the status and never carries it alone. The words and the sign say the state first.
- **Colour roles:** `awake` green means awake confirmed by the browser and nothing else; `action` is the main button; `paused` means paused or needs a tap; `blocked` means not awake; `info` is information. A choice is an `ink` fill with a tick, never green.
- **Type:** Hanken Grotesk for the whole interface, through the `type-*` classes. No all-capital labels and no gradient words. The clock faces keep their own lettering.
- **Tokens:** take colour, type, spacing, radius and time from `apps/site/app/globals.css` through their Tailwind names; the extension uses the `--at-*` tokens in `apps/extension/src/styles/tokens.css`. Never add raw values.
- **Time:** 12-hour AM/PM in `en`, "tomorrow" past midnight, and the end time shown before starting.
- **Motion:** it explains what changed. `transform` and `opacity` only, no bounce, no loops while a session runs, and every change can be interrupted. Follow `prefers-reduced-motion`.
- **Interaction:** panels open beside the clock and never cover it; real `<button>` and `<a>` elements; targets at least 44 px; WCAG 2.2 AA contrast; logical CSS properties.
- **Copy:** plain and honest, no em dashes in new copy, no marketing adjectives. No email address anywhere.

## Workflow

- **Changing a contract?** Update the docs in the same change: `docs/00-conventions.md` first for identifiers.
- **Before any push:** `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` and `pnpm size` must all be green. `main` deploys production.
