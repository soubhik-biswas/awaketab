import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { HeroButtons, Opening } from '@/components/site/page-hero';
import { LinkRows, Page, Section, type ILinkRow } from '@/components/site/page-parts';
import { systemMetadata } from '@/components/site/system-page';
import type { TLocale } from '@/i18n/locales';
import { articleIn, articlePath } from '@/lib/content';
import { ROUTES, toolHref, type TContentKind } from '@/lib/routes';
import { titleFor } from '@/lib/seo';

// What people look for most; the page shows the first three that its language has.
const POPULAR: ReadonlyArray<readonly [TContentKind, string]> = [
  ['guides', 'windows-11-screen-turns-off-after-1-minute'],
  ['on', 'iphone-safari'],
  ['for', 'cooking'],
  ['for', 'presentations'],
];
const SHOWN = 3;

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as TLocale;
  const t = await getTranslations({ locale, namespace: 'site.sys.notfound' });
  return { ...systemMetadata(t('h1'), t('description'), '/404', locale), alternates: {} };
}

// The browser draws this page from the missing page's own data, which has no title, so the page carries its own.
export default async function NotFound() {
  const locale = (await getLocale()) as TLocale;
  const t = await getTranslations({ locale, namespace: 'site' });
  const td = await getTranslations({ locale, namespace: 'page.daylight.notFound' });
  const guides: ILinkRow[] = POPULAR.flatMap(([kind, slug]) => {
    const a = articleIn(kind, slug, locale);
    return a ? [{ href: articlePath(kind, slug, locale), title: a.h1 }] : [];
  }).slice(0, SHOWN);
  const target = locale === 'en' ? {} : { lang: 'en' };
  const more: ILinkRow[] = [
    { href: ROUTES.support, title: t('foot.links.support'), ...target },
    { href: ROUTES.guides, title: t('foot.links.guides'), ...target },
    { href: ROUTES.help, title: t('foot.help'), ...target },
  ];
  return (
    <>
      <title>{titleFor(t('sys.notfound.h1'))}</title>
      <Page>
        <Opening>
          <div className="grid gap-8 pt-6 pb-14 min-[600px]:min-h-140 min-[600px]:grid-cols-[300px_minmax(0,1fr)] min-[600px]:items-center min-[600px]:gap-14 min-[1000px]:min-h-155 min-[1000px]:grid-cols-[420px_minmax(0,1fr)] min-[1000px]:gap-24">
            <div
              aria-hidden="true"
              className="relative ms-6 mt-2 grid aspect-[.82] w-55 -skew-x-9 grid-cols-2 gap-3 min-[600px]:w-65 min-[1000px]:ms-12 min-[1000px]:w-90"
            >
              {[0, 1, 2, 3].map((pane) => (
                <i
                  key={pane}
                  className="relative bg-ink/20 shadow-[inset_12px_-12px_24px_-12px_var(--scrim)] dark:bg-well dark:shadow-none dark:inset-ring-[1.5px] dark:inset-ring-line"
                >
                  {pane === 1 && <span className="absolute inset-x-0 top-0 h-2 bg-sun" />}
                </i>
              ))}
            </div>
            <div className="grid gap-6">
              <h1 className="m-0 type-title">{t('sys.notfound.h1')}</h1>
              <p className="m-0 at-lead">{t('sys.notfound.lead')}</p>
              <HeroButtons primary={{ href: toolHref(locale), label: t('cta._') }} />
              <p className="m-0 type-small text-ink-2">{td('code')}</p>
            </div>
          </div>
        </Opening>
        <Section id="nf-guides">
          <h2 className="m-0 mb-3 type-subhead">{td('looking')}</h2>
          <LinkRows
            className="min-[600px]:grid min-[600px]:grid-cols-2 min-[600px]:gap-x-10"
            items={[...guides, ...more]}
          />
        </Section>
      </Page>
    </>
  );
}
