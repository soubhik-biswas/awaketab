import { WifiOff } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { StartCard } from '@/components/site/article/start';
import { Opening } from '@/components/site/page-hero';
import { SiteFace } from '@/components/site/site-face';
import { FocusHeading, ReloadLink } from '@/components/site/system-client';
import { systemMetadata } from '@/components/site/system-page';
import { localePath } from '@/i18n/locales';
import { PRO_ENABLED } from '@/lib/features';
import { localeParam } from '@/lib/seo';

// Sync only exists with Pro, so the free build's copy leaves it out.
const FREE = PRO_ENABLED ? '' : 'Free';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await localeParam(params);
  const t = await getTranslations({ locale, namespace: 'site.sys' });
  return systemMetadata(t('offline.h1'), t(`offline.description${FREE}`), localePath(locale, '/offline'), locale);
}

// The service worker shows this page, in the visitor's language, for an address it has no copy of while offline.
// There is no light on the wall: the clock is the only bright thing.
export default async function OfflinePage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = await localeParam(params);
  const t = await getTranslations({ locale, namespace: 'site.sys' });
  const td = await getTranslations({ locale, namespace: 'page.daylight.offline' });
  return (
    <div className="at-page" data-bare>
      <Opening>
        <div className="grid min-h-[calc(100svh-var(--site-head,72px))] content-center gap-8 pt-2 pb-10 min-[1000px]:grid-cols-[minmax(0,1fr)_380px] min-[1000px]:items-center min-[1000px]:gap-24">
          <div>
            <p className="m-0 mb-4 flex items-center gap-3 font-semibold">
              <WifiOff className="size-6 flex-none" strokeWidth={1.75} aria-hidden="true" />
              {td('line')}
            </p>
            <FocusHeading>{t('offline.h1')}</FocusHeading>
            <p className="m-0 mt-4.5 at-lead">{t(`offline.lead${FREE}`)}</p>
            <p className="m-0 mt-5">
              <ReloadLink label={td('retry')} busy={td('retrying')} />
            </p>
          </div>
          <div className="grid justify-items-center gap-4">
            <SiteFace face="ring" size={340} phoneSize={250} total={3600} motion="off" bare />
            <StartCard preset="p60" mode="standard" locale={locale} />
          </div>
        </div>
      </Opening>
    </div>
  );
}
