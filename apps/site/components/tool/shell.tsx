'use client';

import { ChevronDown, Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Sign } from '@/components/daylight/sign';
import { WindowLight } from '@/components/daylight/window-light';
import { ConsentRow } from '@/components/site/consent';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useMounted } from '@/lib/surfaces/hooks';
import { STAGE_ID } from '@/lib/tool/stage-id';
import type { TToolLang } from '@/lib/tool/strings';
import type { TT } from './context';
import { lightFor } from './fit';
import { TabBarView, TopBarView } from './top-bar';

export function Headline({ lang, t, className }: { lang: TToolLang; t: TT; className?: string }) {
  return (
    <h1 lang={lang} className={cn('tm-headline', className)}>
      {t('set.h1a')}
      {lang === 'ja' || lang === 'zh' ? '' : ' '}
      {t('set.h1b')}
    </h1>
  );
}

// Large screens only: the question about counting this visit, and the way down to the story.
export function Foot() {
  const t = useTranslations('tool.daylight.timer');
  return (
    <div className="tm-foot tm-tuck">
      <ConsentRow placement="foot" />
      <a
        href="#story"
        className="ms-auto inline-flex min-h-11 items-center gap-1.5 px-2.5 font-medium text-ink no-underline underline-offset-4 hover:underline"
      >
        {t('story')}
        <ChevronDown className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
      </a>
    </div>
  );
}

export const START_QUEUED = 'data-tg-queued';

// Runs as the page is read, before the tool's own code: it notes which keys this computer has, and a tap on the start
// button is remembered, so the tool starts the session as soon as it is ready.
const EARLY = `(function(d){if(!/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent))d.documentElement.setAttribute('data-keys','pc');d.addEventListener('click',function(e){var t=e.target;if(t&&t.closest&&t.closest('[data-tg-start]'))d.documentElement.setAttribute('${START_QUEUED}','')},true)})(document)`;

// What the server sends and the first paint shows: the timer at rest, with the headline, the start button and the skip
// link's target in the HTML. It uses the working tool's own parts and classes, so nothing moves when that takes over.
export function ToolShell({ lang }: { lang: TToolLang }) {
  const t: TT = useTranslations('tool.glance');
  const tt = useTranslations('tool');
  const hydrated = useMounted();
  return (
    <div className="tm-frame" data-mode="ready">
      <WindowLight {...lightFor('idle', 0)} veil={1} className="vibe-calm" />
      <header className="tm-top">
        <TopBarView t={t} state="idle" />
      </header>
      <div className="tm-body">
        <main id={STAGE_ID} tabIndex={-1} aria-label={t('stage.label')} className="tm-view">
          <div className="tm-in">
            <div className="tm-say">
              <p className="tm-status">
                <Sign state="idle" />
                <span>{t('pill.idle')}</span>
              </p>
            </div>
            <div className="tm-words">
              <p aria-hidden="true">&nbsp;</p>
              <Headline lang={lang} t={t} />
            </div>
            <div className="tm-act">
              <p aria-hidden="true" className="tm-ends">
                &nbsp;
              </p>
              <Button size="lg" data-tg-start="" className="tm-main">
                <Play className="fill-current" aria-hidden="true" />
                {t('set.cta', { len: `1 ${t('unit.h')}` })}
              </Button>
              <noscript>
                <span className="block type-small text-ink-2">{tt('noscript')}</span>
              </noscript>
            </div>
            <div aria-hidden="true" className="tm-clock">
              <div className="tm-dial" data-round="" />
            </div>
            <div aria-hidden="true" className="tm-day" />
            <Foot />
          </div>
        </main>
      </div>
      <nav aria-label={t('stage.label')} className="tm-tabs">
        <TabBarView t={t} />
      </nav>
      {hydrated ? null : <script dangerouslySetInnerHTML={{ __html: EARLY }} />}
    </div>
  );
}
