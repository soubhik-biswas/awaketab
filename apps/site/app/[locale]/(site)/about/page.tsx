import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { WRAP } from '@/components/site/article/frame';
import { DataTable, tx, yes } from '@/components/site/blocks';
import { JsonLd } from '@/components/site/json-ld';
import { Opening } from '@/components/site/page-hero';
import { Defs, Page, Section } from '@/components/site/page-parts';
import { lockPillLabel, type TLock } from '@/components/site/pill-copy';
import { Kbd } from '@/components/ui/kbd';
import { PRO_ENABLED } from '@/lib/features';
import { panelHref, ROUTES } from '@/lib/routes';
import { englishOnly, pageMetadata, personSchema, titleFor } from '@/lib/seo';
import { cn } from '@/lib/utils';

const COFFEE = 'https://buymeacoffee.com/awaketab';
const LOCK_STATES: readonly TLock[] = ['idle', 'requesting', 'held', 'lost', 'denied', 'unsupported', 'fallback'];
const JOURNEYS = [
  'Acquisition',
  'Denial',
  'Release on hidden tabs',
  'Reacquisition',
  'Fallback behaviour',
  'Multi-tab warnings',
];
const CREDITS = [
  ['Next.js and React', 'https://nextjs.org/', 'The website and the timer', 'MIT'],
  ['Radix UI and shadcn/ui', 'https://ui.shadcn.com/', 'Accessible panels, menus, switches and tooltips', 'MIT'],
  ['cmdk', 'https://cmdk.paco.me/', 'The command palette', 'MIT'],
  ['Vaul', 'https://vaul.emilkowal.ski/', 'Bottom sheets on phones and tablets', 'MIT'],
  ['Sonner', 'https://sonner.emilkowal.ski/', 'Toasts, such as the one after you add time', 'MIT'],
  ['GSAP', 'https://gsap.com/', 'The moving parts of the clock faces', 'GSAP standard licence'],
  ['Motion', 'https://motion.dev/', 'Interface transitions', 'MIT'],
  ['Lucide', 'https://lucide.dev/', 'The interface icons, by the Lucide contributors', 'ISC'],
  ['next-intl', 'https://next-intl.dev/', 'The eight languages', 'MIT'],
  ['Serwist', 'https://github.com/serwist/serwist', 'The offline page and widgets', 'MIT'],
  [
    'Hanken Grotesk',
    'https://github.com/marcologous/hanken-grotesk',
    'Every word of the interface, by Alfredo Marco Pradil',
    'SIL OFL 1.1',
  ],
  ['Inter', 'https://rsms.me/inter/', 'The digits of many clock faces, by Rasmus Andersson', 'SIL OFL 1.1'],
  ['Instrument Serif', 'https://github.com/Instrument/instrument-serif', 'The Type face, by Instrument', 'SIL OFL 1.1'],
  ['Geist Mono', 'https://vercel.com/font', 'Small labels on the clock faces, by Vercel', 'SIL OFL 1.1'],
  [
    'Archivo',
    'https://github.com/Omnibus-Type/Archivo',
    'The Neon, Bauhaus, Poster and HUD faces, by Omnibus-Type',
    'SIL OFL 1.1',
  ],
  ['IBM Plex Serif', 'https://github.com/IBM/plex', 'The Luxe, Words and E-ink faces, by IBM', 'SIL OFL 1.1'],
  ['Noto Sans', 'https://fonts.google.com/noto', 'Japanese, Chinese and Hindi text, by Google', 'SIL OFL 1.1'],
] as const;
const PRINCIPLES = [
  [
    'A tab is not a system setting',
    'A normal browser tab cannot guarantee operation while hidden, prevent system sleep after a laptop lid closes, or override battery-saving policy.',
  ],
  [
    'No fake input',
    'AwakeTab does not simulate mouse movement or keystrokes and does not claim to keep chat presence indicators available.',
  ],
  ['Nothing else on the awake screen', 'The awake screen carries no advertising or third-party scripts.'],
  [
    'Open to inspection',
    'The core wake-lock package is developed as open-source software so its state transitions can be inspected independently.',
  ],
] as const;

// The keys the tool listens for (components/tool/keys.ts), in the order a session uses them.
const KEYS = [
  ['Space', 'Keep awake · pause · resume'],
  ['Enter', 'Start the session, before one is running'],
  ['← →', 'Pick a shorter or longer length, before one is running'],
  ['+', 'Add 5 minutes'],
  ['−', 'Take 5 minutes off'],
  ['F', 'Open Faces'],
  ['V', 'Open Vibes'],
  ['R', 'Open Recents'],
  [',', 'Open Settings'],
  ['⇧ F', 'Fullscreen'],
  ['?', 'Command palette, which lists every command'],
  ['⌘ K · Ctrl K', 'Command palette, from anywhere on the page'],
  ['Esc', 'Close a panel or the palette'],
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: 'en', namespace: 'page.about' });
  return pageMetadata({
    title: titleFor('A small tool with one job.'),
    description: t('description'),
    path: ROUTES.about,
    og: { image: 'og-02', alt: 'AwakeTab: keep this screen awake' },
  });
}

// One part of the letter: its name beside its words from a tablet up.
function Part({ h, children }: { h: string; children: ReactNode }) {
  return (
    <section className="grid gap-2 pb-7 min-[600px]:grid-cols-[180px_minmax(0,1fr)] min-[600px]:gap-8 min-[1000px]:grid-cols-[300px_minmax(0,1fr)]">
      <h2 className="m-0 type-subhead">{h}</h2>
      <div className="at-prose">{children}</div>
    </section>
  );
}

const feedback = (
  <a href={panelHref('feedback')} className="at-link">
    Settings → Send feedback
  </a>
);

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  await englishOnly(params);
  const tt = await getTranslations({ locale: 'en', namespace: 'tool' });
  return (
    <>
      <JsonLd schema={personSchema()} />
      <Page>
        <Opening light={{ p: 0.3, glow: 0.9 }}>
          <div className="pt-12 pb-18 min-[1000px]:pt-20 min-[1000px]:pb-28">
            <h1 className="m-0 type-display">A small tool with one job.</h1>
            <p className="m-0 mt-6 max-w-[34em] at-lead">
              AwakeTab keeps a screen on while you need it and lets it sleep when you don’t. We would rather do that one
              thing honestly than do many things loudly.
            </p>
          </div>
        </Opening>

        <article id="ab-why" className={cn('scroll-mt-6 pt-12 pb-5 min-[600px]:pt-18 min-[600px]:pb-10', WRAP)}>
          <Part h="Why it exists">
            <p>
              Screens go dark at the worst moments — mid-recipe, mid-slide, mid-download. Browsers can now ask to keep
              the display on, but nothing made that simple, visible and honest. AwakeTab requests a browser wake lock,
              shows the result honestly, and makes the common timer and until-time workflows fast without requiring an
              account.
            </p>
          </Part>
          <Part h="How we make money">
            <ul>
              {(PRO_ENABLED
                ? [
                    'Pro, for people who sync devices. Keeping awake stays free.',
                    'One clearly labelled ad slot on content pages — never on the timer, never animated.',
                    'No selling of data. There is very little data to sell, and we keep it that way.',
                  ]
                : [
                    'Today, we don’t: every feature is free and there is nothing to buy.',
                    'No ads on the timer, ever. No page shows an ad today; if guides carry one later, it will be a single, clearly labelled slot that never animates.',
                    'No selling of data. There is very little data to sell, and we keep it that way.',
                  ]
              ).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </Part>
          <Part h="Who we are">
            <p>
              AwakeTab is an independent project built and maintained by Soubhik Biswas. Say hello from {feedback}{' '}
              inside the tool; Soubhik reads every message. If AwakeTab is useful, you can{' '}
              <a href={COFFEE} rel="noopener" target="_blank" className="at-link">
                buy Soubhik a coffee
              </a>{' '}
              — no widget, account or extra script, just a link.
            </p>
          </Part>
        </article>

        <section
          id="ab-claims"
          aria-labelledby="ab-claims-h"
          className="scroll-mt-6 bg-ink py-14 text-on-ink min-[1000px]:py-22 dark:bg-well dark:text-ink"
        >
          <div className={cn('grid gap-6 min-[1000px]:grid-cols-[300px_minmax(0,1fr)] min-[1000px]:gap-8', WRAP)}>
            <h2 id="ab-claims-h" className="m-0 type-title text-balance">
              What AwakeTab will not claim
            </h2>
            <ul
              role="list"
              className="m-0 grid list-none gap-5 p-0 min-[600px]:grid-cols-2 min-[600px]:gap-x-12 min-[600px]:gap-y-8"
            >
              {PRINCIPLES.map(([title, body]) => (
                <li key={title} className="max-w-[52ch] type-subhead leading-[1.45] font-normal">
                  <b className="block font-bold">{title}</b>
                  {body}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <Section
          id="ab-test"
          h="How AwakeTab is checked"
          sub="Real-device results are pending until the manual run is recorded."
          className="pt-14 min-[600px]:pt-16"
        >
          <p className="m-0 mb-8 max-w-[68ch]">
            The lock layer is tested as a seven-state transition machine. Browser journeys inject a controllable Wake
            Lock implementation and verify acquisition, denial, release on hidden tabs, reacquisition, fallback
            behaviour and multi-tab warnings. Device claims are kept in the support matrix and are refreshed separately
            from application code.{' '}
            <a href="/learn/how-we-tested" className="at-link">
              How AwakeTab is checked
            </a>
          </p>
          <div className="grid gap-8 min-[1000px]:grid-cols-[7fr_5fr] min-[1000px]:gap-18">
            <DataTable
              label="The seven lock states"
              cols={['Lock state', 'What the pill says']}
              template="1fr 1.6fr"
              rows={LOCK_STATES.map((id) => [tx(id, true), tx(lockPillLabel(tt, id))])}
            />
            <DataTable
              label="What the browser journeys verify"
              cols={['Journey', 'Checked']}
              template="1.6fr 1fr"
              rows={JOURNEYS.map((label) => [tx(label, true), yes('Yes')])}
            />
          </div>
        </Section>

        <Section
          id="accessibility"
          h="Accessibility"
          sub="The target is WCAG 2.2 AA, in light, dark and OLED and in every supported language."
        >
          <div className="grid gap-10 min-[1000px]:grid-cols-[7fr_5fr] min-[1000px]:gap-24">
            <div className="at-prose">
              <p>
                Everything works by keyboard, by touch and with a screen reader. Single-key shortcuts only fire while
                the timer has focus and no panel is open — never while you type in a field or the palette — and the
                palette shows each one next to its command.
              </p>
              <ul>
                <li>Status is always an icon and words, plus a solid or hollow dot — never colour alone.</li>
                <li>
                  The countdown is never read out every second. The clock is a timer whose label changes once a minute;
                  start, extend, five minutes left, a hidden tab and the end are announced politely, and only a refused
                  wake lock interrupts.
                </li>
                <li>
                  With reduced motion on, the faces stop sweeping, flipping and glowing and sheets fade instead of
                  sliding; the digits still change once a second.
                </li>
                <li>
                  Every control is at least 44 px with a focus ring you can always see, no text is smaller than 12 px,
                  and pages reflow to one column at 200 % zoom.
                </li>
              </ul>
              <p>
                Found something that gets in your way? Tell us from {feedback} and pick “Something broke”: your browser
                and device are attached, so add the page and any assistive technology you use.
              </p>
            </div>
            <div>
              <h3 className="m-0 mb-3 type-subhead">Keyboard shortcuts</h3>
              <Defs
                row="grid-cols-[108px_minmax(0,1fr)] items-center"
                items={KEYS.map(([key, action]) => ({
                  key,
                  term: (
                    <span className="flex flex-wrap gap-1">
                      {key.split(' · ').map((combo) => (
                        <Kbd key={combo}>{combo}</Kbd>
                      ))}
                    </span>
                  ),
                  text: action,
                }))}
              />
            </div>
          </div>
        </Section>

        <Section
          id="credits"
          h="Credits"
          sub="AwakeTab stands on open-source work. Each of these loads only with the feature that uses it."
        >
          <DataTable
            label="Credits"
            cols={['Project', 'Used for', 'Licence']}
            template="1fr 2fr 0.8fr"
            rows={CREDITS.map(([name, href, use, licence]) => [
              tx(
                <a href={href} rel="noopener" target="_blank" className="at-link">
                  {name}
                </a>,
                true,
              ),
              tx(use),
              tx(licence),
            ])}
          />
        </Section>

        <Section id="contact" h="Contact">
          <p className="m-0 max-w-[68ch]">
            There is no support email: feedback inside the tool is the one channel. Open the timer, then {feedback} for
            help, bug reports or device results that differ from the support matrix.
            {PRO_ENABLED && ' Plans, receipts, refunds and deleting your Pro data live in Settings → Account.'}
          </p>
        </Section>
      </Page>
    </>
  );
}
