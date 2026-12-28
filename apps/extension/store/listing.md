# Store listing — AwakeTab — Keep your screen awake

Copy for the Chrome Web Store and Edge Add-ons, from `docs/plan/glance/LISTING_COPY.md` (the marketing board), changed only where the first release differs from it: the popup's four lengths, the eight languages the package ships, the real help and privacy addresses, and no Pro paragraph, because Pro is switched off at launch. Use with [the release guide](PUBLISHING.md), [reviewer instructions](reviewer-instructions.md) and [privacy disclosures](privacy-disclosures.md). Store form fields use plain text; keep the paragraph spacing and drop the Markdown when pasting. There is no email address anywhere: support and feedback are in the app (Settings → Send feedback) and on the help centre.

## Identity

| Field | Value |
|---|---|
| Name (33 / 75) | AwakeTab — Keep your screen awake |
| Summary (115 / 132) | Keep your screen on with one click. A calm clock shows the time left. 75 faces, all free — no account, no tracking. |
| Category | Productivity → Tools |
| Language | English, Spanish, Portuguese (Brazil), German, French, Japanese, Chinese (Simplified) and Hindi: the eight languages in the package |
| Homepage | https://awaketab.com/extension |
| Support | https://awaketab.com/help, and Settings → Send feedback inside AwakeTab |
| Privacy policy URL | https://awaketab.com/privacy#extension |
| Price | Free |

## Description

```text
Keep your screen awake — only for as long as you need.

AwakeTab stops your display from dimming or going to sleep while you read a recipe, present slides, watch a dashboard or wait for a long download. Pick a length, click once, and a big, calm clock shows exactly how much time is left. When the time is up, your computer goes back to its normal sleep settings.

WHAT YOU GET — ALL FREE
• One click from the toolbar: 15 min, 30 min, 1 hour or no end
• Time left on the icon badge, so you never need to open anything
• Works in any tab, and while you use other apps
• 75 clock faces — analog, digital and ambient — and six living backgrounds
• Presets for the things you do every day (Kitchen, Slides, Night desk…)
• Light, dark and OLED themes, 12- or 24-hour time, eight languages
• Keyboard shortcuts and full screen-reader support

HONEST BY DESIGN
• Green means your screen really is being kept awake. If your computer or browser refuses (battery saver, a work policy), AwakeTab says so in plain words and shows the fix.
• Nothing keeps running after the time is up.

PRIVATE BY DEFAULT
• No account. No ads. No tracking.
• Settings, presets and history stay on this device.

Help: https://awaketab.com/help
Feedback: open AwakeTab → Settings → Send feedback.
```

## Single purpose

Keeps the computer's display awake for a length of time the user chooses, and shows how much time is left.

## Permission justifications

| Permission | Why |
|---|---|
| `power` | Asks the operating system to keep the display awake (chrome.power.requestKeepAwake('display')) while a session runs, and releases it when the session ends or is stopped. |
| `alarms` | Ends the session at the chosen time and updates the time left on the icon badge, even when the popup is closed. |
| `storage` | Saves settings, presets, the chosen face and session history on this device. |
| `offscreen` | Plays the optional end-of-session chime, which needs an audio context. |
| `activeTab` | Used only after the user clicks the AwakeTab icon on a site, so that Options can offer to add that site's address. |
| `optional host permissions` | Requested one site at a time, only for sites the user adds to 'Always keep these sites awake', so the extension can tell when that site is open. Page content is never read. |

**Remote code:** No. All code ships inside the package.

## Privacy practices (data usage form)

- **Data collected:** None by default. Only when the user chooses to send feedback: the message, plus browser and device type.
- **Sold or transferred to third parties:** No.
- **Used for anything unrelated to the single purpose:** No.
- **Used to decide creditworthiness or for lending:** No.
- **Privacy policy URL:** https://awaketab.com/privacy#extension

> Have legal review the privacy answers and the policy before submitting. The answers must match what the build actually sends.

## Images

Drawn by the site's own components on the development page `/dev/assets?frame=<name>` (`apps/site/app/dev/assets/`), so they show the real product. Do not edit the files by hand; when the product changes, draw them again from that page.

| File (`store/glance/chrome-web-store/`) | Size | Field |
|---|---|---|
| `cws-01.png` … `cws-05.png` | 1280 × 800 | Screenshots, in that order (light, dark, light, light, light) |
| `promo-small-440x280.png` | 440 × 280 | Small promo tile (required) |
| `promo-marquee-1400x560.png` | 1400 × 560 | Marquee promo tile |
| `icon-128.png` | 128 × 128, transparent | Store icon (96 px artwork, 16 px padding) |
| `edge-logo-300.png` | 300 × 300, transparent | Edge Add-ons logo |

Product Hunt and launch-post images live in `docs/launch/` with their copy.

## Package

Use `pnpm -F extension publish:package --current` for the first unpublished version, or `pnpm -F extension publish:package` to choose a later version bump. It validates and builds with purchases disabled, then writes `AwakeTab-v<version>.zip` to the Desktop. It does not submit to a store. See [packaging and recovery](PUBLISHING.md#packaging-and-recovery).
