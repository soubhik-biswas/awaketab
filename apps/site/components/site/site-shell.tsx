import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import type { TLocale } from '@/i18n/locales';
import { STAGE_ID } from '@/lib/tool/stage-id';
import { cn } from '@/lib/utils';
import { ConsentRow } from './consent';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

// Every website page: the header, the page and the footer. The home page passes the timer as `top` in the header's
// place. The page brings its own sections, side margins and spacing; `--site-head` lets its opening start behind the
// header.
export async function SiteShell({ locale, top, children }: { locale: TLocale; top?: ReactNode; children: ReactNode }) {
  const t = await getTranslations({ locale, namespace: 'tool' });
  // The timer's stage is the home page's main landmark, so the story below it is a plain region.
  const Body = top ? 'div' : 'main';
  return (
    <div
      className={cn(
        'relative flex min-h-svh flex-col overflow-x-clip bg-wall-hi text-ink',
        !top && '[--site-head:72px]',
      )}
    >
      <a
        href={top ? `#${STAGE_ID}` : '#content'}
        className="sr-only z-(--z-toast) inline-flex h-11 items-center rounded-control border border-edge bg-sheet px-4 text-[17px] font-semibold text-ink no-underline shadow-e2 focus:not-sr-only focus:fixed focus:start-3 focus:top-3"
      >
        {top ? t('skipTimer') : t('skip')}
      </a>
      {top ?? <SiteHeader locale={locale} />}
      <Body id="content" tabIndex={-1} className={cn('relative outline-none', !top && 'flex-1 bg-sheet')}>
        {children}
      </Body>
      {!top && <ConsentRow placement="below" />}
      <SiteFooter locale={locale} />
    </div>
  );
}
