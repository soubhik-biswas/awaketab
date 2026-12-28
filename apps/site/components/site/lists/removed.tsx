import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { ROUTES, startHref } from '@/lib/routes';
import { START } from '../article/frame';
import { StartLink } from '../article/start';
import { EndsAt } from '../ends-at';
import { Opening } from '../page-hero';

// A shared setup whose link was turned off or cannot be read: what happened, and a session of one's own.
export async function RemovedSetup() {
  const t = await getTranslations({ locale: 'en', namespace: 'site.sys' });
  const tt = await getTranslations({ locale: 'en', namespace: 'tool' });
  const [before = '', after = ''] = tt('glance.face.ends', { time: '{time}' }).split('{time}');
  return (
    <div className="at-page flex min-h-full flex-col bg-wall [&>.at-opening]:flex-1">
      <Opening light={{ p: 0.62, slat: 0.3, glow: 0.8 }}>
        <div className="flex min-h-[420px] max-w-[720px] flex-col items-start justify-center gap-6 py-12 min-[900px]:min-h-[600px]">
          <div>
            <h1 className="m-0 type-title">{t('removed.h1')}</h1>
            <p className="m-0 mt-4 at-lead">{t('removed.lead')}</p>
          </div>
          <div className="flex w-full flex-wrap gap-3">
            <StartLink href={startHref('p60', 'standard')} label={`${t('removed.start')} · ${tt('preset.p60._')}`} />
            <Button asChild variant="secondary" size="lg" className={START}>
              <a href={ROUTES.help}>{t('help')}</a>
            </Button>
          </div>
          <p className="m-0 type-body">
            {before}
            <EndsAt minutes={60} locale="en" tomorrow={tt('when.tomorrow', { time: '{time}' })} fallback="…" />
            {after}
          </p>
        </div>
      </Opening>
    </div>
  );
}
