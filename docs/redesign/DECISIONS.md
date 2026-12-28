# Design decisions

AwakeTab's design is "Daylight". The design system is [`DESIGN.md`](../../DESIGN.md) and the front-end specification is [`docs/05-frontend-spec.md`](../05-frontend-spec.md).

This page records the decisions that still govern the code, each with its date, what was decided and why. Entries dated before 27 December 2026 were made for the earlier design, "Glance", and stay here where they still hold; "the brief" and "the board" in them mean that design. Where an older entry disagrees with the Daylight section, the Daylight section wins.

To change a decision, open an issue that links the entry and says what is new ([GOVERNANCE.md](../../GOVERNANCE.md)). A decision that is replaced is removed from this page; the history is in git.

---

## Daylight

- **The light is the time left** · 27 Dec 2026. The screen is a wall with window light on it, and shade follows the light across as time passes. Why: it makes the time left visible as something calm, which suits a screen that people start in three seconds and look at for an hour.
- **The light moves every 30 seconds** · 27 Dec 2026. It moves by a transform, stops in a hidden tab and jumps to the right place on return. Why: it runs for hours, so it has to cost almost nothing.
- **The start animation waits for the browser** · 28 Dec 2026. The blinds open only after the lock is confirmed. Why: light flooding in while the browser is still deciding would claim something that is not yet true.
- **Green means confirmed awake and nothing else** · 27 Dec 2026. A choice, a saved preset or a switch that is on is an ink fill with a tick. Signal colours go on signs, lines and edges, and the words stay in ink. Why: the one colour that says "it works" must never say anything else.
- **One typeface** · 27 Dec 2026. Hanken Grotesk for the whole interface. The clock faces keep their own lettering. Why: one download, and the faces already bring plenty of character.
- **Panels stand beside the clock** · 27 Dec 2026. The clock slides aside and is never covered. A dialog appears only for something that cannot be undone. Why: the timer keeps working while a panel is open, so it must stay in view.
- **Faces, backgrounds and sound are one entry, Mood** · 27 Dec 2026. A mood sets all three at once, and each can then be changed. Why: they are chosen together.
- **Stop acts at once and offers Undo** · 27 Dec 2026. Why: a question first would slow everyone down for the few who press it by mistake.
- **One-key shortcuts can be switched off** · 27 Dec 2026. A switch in Settings, on by default. Why: speech control and some screen readers send single keys by accident.
- **The website stands still** · 28 Dec 2026. Nothing enters with an animation and nothing is tied to scrolling. Why: the clock and the main button should be there at once, and articles are for reading.
- **The legal wording did not change** · 28 Dec 2026. The privacy and terms pages took the new look and kept their text. Why: a shorter text needs its own approval.

- **Closed blinds keep clear of the words** · 28 Dec 2026. Before a start the slats show only in a band beside the clock, on the timer, the mini clock and the popup, and phones leave them out on pages. The drawings run them behind the text too. Why: thin bright lines through small text make it harder to read.
- **The first-session question** · 28 Dec 2026. "How did it go?" shows once, at the first Time's up, after the clock has moved aside. With Pro switched off, nothing on the timer mentions it.

## Sessions and honest status

- **Nine session states, one reducer** · 31 Oct 2026. The session is a typed reducer (`apps/site/lib/tool/session.ts`) with the brief's nine states; asking for the lock, the video, saving and other tabs live beside it in `apps/site/lib/wake.ts`. One place decides what the pill may say, so the mini clock, the widgets and wall mode cannot disagree with the tool.
- **A hidden tab is "needs you", never paused** · 13 Nov 2026. "Paused" happens only when the person presses Pause: the clock stops, and Resume moves the end time by the length of the pause. A tab that was hidden and lost the lock is "needs you" instead (amber, "Tap to resume · tab was hidden"). Its clock keeps running to the same end time, the lock is asked for again as soon as the tab is visible, and it reads "Awake" again with no tap where the browser allows it. If the end time passes while the tab is hidden, the session ends normally. The brief's state machine sends a released lock to "blocked"; the product keeps "blocked" for a real refusal. Why: the pill had promised an end time, and a clock that stopped by itself broke that promise; "Paused" also described something the person never did.
- **The end time is the real end** · 13 Nov 2026. The stored end time is the moment the session will really end, and it moves forward when a pause is resumed. The tool, the extension and the saved session follow the same rule. Why: with a fixed end time and a separate paused total, a session that had been paused and resumed could be treated as over after a reload.
- **A running session survives a reload without a tap** · 13 Nov 2026. After a reload a running session asks for the lock again by itself. It waits as "needs you" only when the browser wants a tap first, and shows "blocked" only for a cause a tap cannot fix. Why: the update banner's reload, or an accidental refresh, should not cost the person their session.
- **Blocked names the real reason** · 31 Oct 2026. The brief draws the blocked state as "battery saver". Browsers never report battery saver, and battery savers do not refuse a wake lock in Chromium or WebKit. So the pill, the banner and Help & fixes name what the browser actually said: an insecure page, a page policy, or "the browser said no". The "battery saver" wording appears only when the Battery Status API reports a low, unplugged battery.
- **A warning only while the browser is refusing** · 31 Oct 2026. A refusal is ignored while a lock is held, and a blocked state records when it was checked. "Not awake", the red banner and the fix never show over a working session.
- **The video fallback must be seen playing** · 13 Nov 2026. Where the browser has no wake lock, a clip with a video track and a silent audio track plays at 1 × 1 px, not muted. The state reads "Awake via video" only once playback is seen to advance, and it stops saying so if the clip stalls. Why: browsers keep the display on only for a video they treat as real media, and a clip that the browser accepted but never played kept nothing awake.
- **Other tabs are forgotten after ten seconds** · 13 Nov 2026. A tab that holds the lock says so every 3 seconds; a tab not heard from for 10 seconds no longer counts. Why: a tab that crashed or was discarded without saying goodbye could leave "Another tab is keeping this screen awake" on screen.

## The tool

- **Keyboard** · 31 Oct 2026. Single-key shortcuts act only while focus is inside the tool, no panel is open and nothing is being typed, so Space scrolls the story below the tool when focus is on the page. `?` opens the command palette, which lists every command with its key, because the brief draws no shortcuts sheet. The palette shows only keys that are bound.
- **Focus order** · 31 Oct 2026. The status line is a focus stop with its live region off, because the tool's announcer already speaks each change once.
- **Narrow screens** · 31 Oct 2026. Below 360 px the top bar drops the wordmark (the mark stays, named for screen readers), and the status pill and the toast wrap instead of truncating.
- **Share link** · 31 Oct 2026. The share panel's link is the tool's address with its options (`/?preset=p60&face=ring&vibe=aurora`, plus `autostart=1` for "Start straight away"), because the short `/s/` page cannot carry a background or the newer faces. It never carries a name, history, device or place.
- **Face studio is free** · 31 Oct 2026. The accent and glow are saved on the device. Routing it through Pro sent people without Pro to a page that had nothing for them.
- **Feedback** · 31 Oct 2026. A note stores the rating, topics, text, browser family, device tier, session count and app version for two years. Anything in the text that looks like an email address or a phone number is replaced with "[removed]" before it is stored.
- **Motion** · 31 Oct 2026. Motion drives the interface transitions, as the brief asks. The faces keep their GSAP loops, which already stop under reduced motion.
- **Living backgrounds** · 31 Oct 2026. They rest on Still, under reduced motion and when the battery is low and unplugged. Lively runs the same layers about 40 % faster; Calm is the drawn speed.
- **The week chart is plain SVG** · 13 Nov 2026. The "This week" chart in Recents is seven bars drawn directly, with no chart library. Why: seven bars do not justify the weight of a library on the tool's page.
- **Components are added when they are used** · 13 Nov 2026. Only the shadcn/ui components the product uses are kept in `apps/site/components/ui`; a new one is added when a screen needs it. Why: unused components and the packages only they needed were weight and upkeep for nothing.

## Clock faces

- **The final 46, and what old ids become** · 31 Oct 2026. LED, Pulse and Terminal are retired, as the brief says. A stored, linked or preset id moves on read: `led` and `terminal` become `lcd` (the closest digital readout), `pulse` becomes `waveform` (the closest animated face), `matrix` becomes `lcd`, and anything unknown becomes Ring. Why: nobody's saved setup should open on an error.
- **Collections** · 31 Oct 2026. Featured (the brief's 18), Digital (15), Analog (14), Ambient (17) and All (46). The faces sheet opens on Featured.
- **Twenty-nine number-motion faces, 75 in all** · 27 Dec 2026. The owner asked for the faces of a "36 ways to change a number" sheet. Seven of the 36 were already here: Odometer is Rolling, Flip Card is Flip, 7-Segment is LCD, Countdown and Ring are both Ring, Gauge is Gauge and Ruler is Tape. The other 29 are new. Why: a second copy of a face under another name would only make the gallery longer.
- **The 46 earlier faces redrawn** · 27 Dec 2026. The owner asked for bolder, more modern faces. Each now has one idea of its own that shows the time left (Tide's water uncovers the rocks, Skeleton's mainspring unwinds, Moon's stars come out), larger digits and a change that moves. Ids, names and order are unchanged, so saved choices keep working. Where the older entries below describe a face differently, this one wins. Why: many of the old drawings were a ring or a card with the same digits inside.
- **A brief end line on narrow dials** · 27 Dec 2026. Before a start, the round dials with a small text area say "ends 9:03 PM" without "600 min", because their digits already show the length and the full line wrapped over the drawing.
- **The Numbers collection** · 27 Dec 2026. The gallery has a Numbers chip after Featured with those 35 faces. Why: they share one idea, how a figure changes, that cuts across Digital, Analog and Ambient.
- **Stepper shows minutes, not buttons** · 27 Dec 2026. The sheet draws − and + keys. The face shows the last minute and the next one in their place. Why: a face is not a control, and a key that does nothing is dishonest.
- **Faces draw with their own palette** · 31 Oct 2026. A face uses the palette of its drawing for each theme, not the page tokens, because the two differ. A state colour (amber, red, sky, the ended grey) overrides the green and any Face studio accent.
- **The face box** · 31 Oct 2026. A bare face is its 360 × 315 artboard, so it sits centred on any tile. With the status caption or the watch-glass case it is square.
- **Faces are not clipped to a rectangle** · 13 Nov 2026. A glow, a halo or a hand that reaches past the artboard is drawn whole. Why: clipping cut glows and halos off in a straight line at the edge of the box.
- **Ten hours or more uses smaller numerals** · 13 Nov 2026. A reading such as 10:00:00 is eight characters, so it takes a tighter size. Why: at the normal size it ran out of its dial or card.
- **Small faces** · 31 Oct 2026. Below 200 px a face hides its secondary text. At 64 px and under it also drops minor ticks, dial numerals and stars, keeping its main shape and digits.
- **Three faces, as drawn** · 31 Oct 2026. Clock of clocks leaves a leading zero blank, so one hour reads "1:00". Diver shows its time left in a raised pill above the hands. Chronograph has no MIN and SEC labels.
- **E-ink at night** · 31 Oct 2026. In dark and OLED the card is inverted and hue-turned, so it reads as night paper and its accent shifts slightly with it.

## Website

- **Targets** · 31 Oct 2026. Footer links keep 40 px rows and the theme and language pills their 28 and 32 px, each with an invisible hit area that reaches 44 px.
- **Page titles** · 31 Oct 2026. Every title is "{headline} · AwakeTab" under 60 characters. A longer headline drops the clause after a colon or question mark, then the suffix. The home page keeps "AwakeTab — Keep this screen awake" from the listing copy.
- **Share images** · 31 Oct 2026. One default image for the home, tool and system pages, and one each for legal and about, Pro and sign-in, and the changelog. Use cases draw a light template; guides, devices, comparisons, docs, help and hubs a dark one; shared links a clock template with their length. A shared-link card leaves out the end time, which depends on when someone opens it.
- **No email** · 31 Oct 2026. Every support line points to Settings → Send feedback (`/?open=feedback`) or to Settings → Account. No page has an email address or a `mailto:` link.
- **Footer theme switch** · 31 Oct 2026. System, Light and Dark set the shared theme. OLED shows as Dark there; the four-card choice stays in the tool's Settings.
- **Footer links** · 31 Oct 2026. Faces and Vibes open the tool with `?open=faces` and `?open=vibes`. RSS is the changelog feed at `/rss.xml`.

## Languages and type

- **Eight tool languages** · 31 Oct 2026. The tool runs in all eight site languages, where the brief draws five. The Language panel lists the six languages the board draws and adds the current one when it is French or Portuguese.
- **The clock follows the 12-hour switch in every language** · 13 Nov 2026. Until the person chooses, English, Japanese, Chinese and Hindi show a 12-hour clock and German, Spanish, French and Portuguese a 24-hour one. Once the 12-hour switch is used, the choice wins in every language. Why: one setting should mean the same thing in every language.
- **Hindi names four parts of the day** · 13 Nov 2026. सुबह from 4:00, दोपहर from 12:00, शाम from 16:00 and रात from 20:00, in place of a two-way AM and PM. Why: Hindi names the part of the day.
- **Japanese and Chinese use the device's fonts** · 13 Nov 2026. The brief names Noto Sans JP and SC as fallbacks after Inter. The product uses the fonts already on the device (Hiragino, Yu Gothic, Meiryo; PingFang, Microsoft YaHei) and downloads nothing. Hindi keeps Noto Sans Devanagari. Why: web fonts for these scripts are large downloads, and the device's own fonts are what readers see everywhere else.
- **English-only pages keep English strings** · 31 Oct 2026. Pages served only in English (Pro checkout, manage and activate, sign-in, help, legal, hubs) keep their strings in English in every catalogue.

## Privacy and analytics

- **Analytics is opt-in** · 13 Nov 2026. Nothing is sent until the person presses Allow on the "Count this visit?" card or turns on "Count my visits" in Settings. "No thanks" sends nothing at all, not even that someone declined. Global Privacy Control and Do Not Track switch counting off even after an Allow. Why: counting people who never agreed is not honest, and the product's promise is honesty. Details: [`docs/ANALYTICS.md`](../ANALYTICS.md).
- **The two answers look the same** · 31 Oct 2026. "No thanks" and "Allow" share one outlined style. The brief says the answers carry equal weight, while the board fills Allow.

## Sign-in, Pro and prices

- **Launch free, Pro later** · 31 Oct 2026. The first release has no Pro and no sign-in. One switch, `NEXT_PUBLIC_PRO_ENABLED`, off by default, hides the Pro page, checkout, sign-in, the account section, the Pro card and the nudge, and those addresses answer 404. All Pro code stays and is tested; [`docs/plan/PREMIUM-LAUNCH.md`](../plan/PREMIUM-LAUNCH.md) is the checklist for switching it on.
- **No paid plan wording at launch** · 13 Nov 2026. While Pro is off, the site, the store listing and the launch copy do not mention a paid plan, a price or a trial. Why: nothing can be bought, so naming a plan would promise something that does not exist.
- **Sign-in is three buttons** · 31 Oct 2026. Continue with Google, Continue with GitHub and Use a passkey. GitHub takes the place of the brief's Apple button. There is no email field, no magic link and no transactional email.
- **Passkeys** · 31 Oct 2026. A passkey can start an account on its own. The account table needs a unique address, so such an account gets an undeliverable placeholder on a reserved domain that is never shown or mailed. A browser cannot tell "cancelled" from "no passkey here", so after an empty attempt the button reads "Create a passkey".
- **What the device remembers about sign-in** · 31 Oct 2026. The method and a name, never an address. When the server no longer backs it, the note is removed and the account card shows the signed-out state. The signed-in page adds a Sign out link, because nothing on the boards signs a person out.
- **Monthly Pro** · 31 Oct 2026. The boards offer Yearly and Monthly, so `pro_monthly` is a renewing plan beside `pro_yearly`. Pay once is no longer offered; pay-once licences already bought keep working.
- **Prices** · 31 Oct 2026. $12 a year is the real price and is shown. The monthly price and the saving stay blank until a monthly price exists; the saving is then computed from the two.
- **No invented former price** · 26 Sep 2026. Never a "was $29" or a struck-through price that nobody paid. Why: it is dishonest, and in some places unlawful.
- **Pro panels in the tool** · 31 Oct 2026. "Start 14-day free trial" opens the Pro page with the chosen plan, where checkout lives. The "Pro is on" panel opens once, when Pro switches on during a visit.
- **The Pro page and the Pro offer** · 31 Oct 2026. The Pro page draws the Pro board. The Yearly or Monthly choice, the 14-day trial button and "Secure checkout by" live on the first step of `/pro/checkout`, and the tool's Pro offer links straight there. The lines "Prices are placeholders until they are set" and "or want the extras" are dropped: the yearly price is real and the extras are free.
- **Checkout** · 31 Oct 2026. The account step is the three sign-in buttons, skipped when already signed in. Only the signed-in account id goes to the payment provider; no address is sent. Receipts are one row that opens the provider's portal.
- **Screens** · 31 Oct 2026. Without a presence service, only this device shows live status with Start or Stop; other screens show when they joined. Without Pro, the panel says sync starts with Pro.

## Extension

- **Scope** · 31 Oct 2026. The popup and options are what the brief draws. There is no system-only level, until-time, add-time chips, schedules, browser-start auto-start, end notification, usage statistics, licence-key entry or welcome page, and no tab opens on install.
- **Four lengths** · 31 Oct 2026. 15 min, 30 min, 1 hour and no end; 1 hour is the default and the popup remembers the last length. While awake, tapping another length restarts with it. Each chip's hit area is the full 48 px row.
- **The store listing says what the popup has** · 13 Nov 2026. The listing copy in the design says "15 min, 30 min, 1 hour, 2 hours or no end" and "five languages". The listing says "15 min, 30 min, 1 hour or no end" and "eight languages", names sign-in as Google, GitHub or a passkey, and has no paragraph about a paid plan. Why: a store listing must describe the package being reviewed.
- **The end chime is off by default** · 13 Nov 2026. Options offers None, Two tones or Bell, and None is the default. A chosen chime plays once when a timed session completes. Why: a new install should make no sound until the person chooses one.
- **The popup shows the website's own face** · 31 Oct 2026. It renders the same face component with the fonts bundled, so every face matches the tool. It shows the person's chosen face, Ring by default.
- **Pause and Stop** · 31 Oct 2026. Pause releases the keep-awake and freezes the time. Stop stands beside Pause and Resume.
- **Blocked** · 31 Oct 2026. Chrome gives no reason and no battery-saver signal, so the popup says "Not awake · the browser said no" or "Not supported". The fix opens the help page.
- **The badge** · 31 Oct 2026. Minutes left on green (`38`, `2h` from 100 minutes, `∞` with no end). With "Show time left on the icon" off it reads ON, so the awake badge always carries words. The toolbar icon does not change; the badge carries the state.
- **Release when hidden** · 31 Oct 2026. Off by default, so the extension works in any tab. With it on, the session belongs to the tab it was started from: another tab in front, or a minimised window, pauses it ("Not awake · tab is hidden"), coming back resumes it, and closing that tab stops it.
- **Add this site** · 31 Oct 2026. Chrome shows a site to the extension only after a toolbar click, so Options reads the most recent site it may see and asks for that one origin. With none, it says to click the AwakeTab icon on the site first.
- **Theme** · 31 Oct 2026. The popup and options follow the theme setting, with the light, dark and OLED tokens.
- **Licence in the extension** · 31 Oct 2026. Everything is free, so nothing checks a licence. One stored by an earlier build is still revalidated and dropped when revoked.

## Mini clock, widgets, wall mode and embed

- **Mini clock** · 28 Dec 2026. It has two sizes, Pause, Stop and +15, and asks before it stops, because a small window is easy to press by mistake. It closes when the session ends or stops.
- **Widgets** · 31 Oct 2026. Large, small and quick start. The Windows widget tags stay `session`, `awake` and `presets`, so installed widgets keep working. The large tile's tap adds 15 minutes while a timed session runs.
- **Wall mode** · 31 Oct 2026. Face and status pill only. Defaults are Bold on OLED; the screen shifts every 3 minutes and dims to 40 % from 10 PM to 6 AM. The board's bottom-left caption is an annotation; that corner holds the hold-to-exit control.
- **Embed** · 28 Dec 2026. A flat card with a 12 px corner and no window light. Why: it is a guest on someone else's page.

## Brand and store files

- **Icons as exported** · 31 Oct 2026. The page head, the web manifest and `favicon.ico` use the design's exported icon files unchanged. `favicon.svg` is the progress-ring mark, with ink and bead following the colour scheme.
- **Store images** · 28 Dec 2026. The store, launch and link-preview images are drawn from the site's own components on the development page `/dev/assets`, light first, so they show the product as it is. The extension's live in one place: `apps/extension/store/glance/chrome-web-store/`. The launch-post images and their copy are in `docs/launch/`. Why: with two copies, one goes stale.

## Licence

- **AGPL for the apps, MIT for the library** · 13 Nov 2026. The website (`apps/site`), the extension (`apps/extension`) and the session engine (`packages/core`) are under the GNU AGPL 3.0 only. The `@awaketab/wake` library (`packages/wake`) stays under MIT. The AwakeTab name and logo are covered by [`TRADEMARKS.md`](../../TRADEMARKS.md), not by either licence. Why: anyone may use, study, change and share the apps, and whoever distributes a changed version or runs one as a service must share their source the same way; the library stays MIT so that any project can use it.
