import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import ratings from '../../../../../data/ratings.json';
import { ConsentRow } from '@/components/site/consent';
import { Answers, Bread, Job, Lecture, Report, Wall } from '@/components/site/home/day';
import { DayLight } from '@/components/site/home/light';
import { JsonLd } from '@/components/site/json-ld';
import { LOCALE_META, localePath, type TLocale } from '@/i18n/locales';
import { homeSchema, localeParam, pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const locale = await localeParam(params);
  const t = await getTranslations({ locale, namespace: 'page.home' });
  return pageMetadata({
    title: t('title'),
    description: t('description'),
    path: localePath(locale, '/'),
    locale,
    noindex: !LOCALE_META[locale].reviewed,
    og: { image: 'og-01', alt: t('ogAlt') },
  });
}

// The story below the timer: one day in six moments, under one shaft of light that stands still.
export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const locale: TLocale = await localeParam(params);
  const t = await getTranslations({ locale, namespace: 'site.daylight.day' });
  const tc = await getTranslations({ locale, namespace: 'content' });
  return (
    <div id="story" className="site-story">
      <JsonLd schema={homeSchema(locale, ratings)} />
      <div className="relative pb-[360px]">
        <DayLight />
        <div className="relative">
          <div className="site-under">
            <ConsentRow placement="below" />
          </div>
          {locale !== 'en' && !LOCALE_META[locale].reviewed && (
            <div className="site-wrap">
              <p role="note" data-translation-pending="" className="m-0 pt-4 type-small text-ink-2">
                {tc('translation.pending')}{' '}
                <a href="/" hrefLang="en" className="text-ink underline underline-offset-4">
                  {tc('translation.original')}
                </a>
              </p>
            </div>
          )}
          <div className="site-wrap pt-14 pb-6 min-[600px]:pt-18 min-[1200px]:pt-24">
            <h2 className="m-0 max-w-[14ch] type-display text-balance">{t('h')}</h2>
          </div>
          <Report locale={locale} />
          <Lecture locale={locale} />
          <Wall locale={locale} />
          <Bread locale={locale} />
          <Answers locale={locale} />
        </div>
      </div>
      <Job locale={locale} />
    </div>
  );
}
