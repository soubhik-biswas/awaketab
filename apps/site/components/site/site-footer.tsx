import { ArrowUpRight, MessageSquare } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import type { TLocale } from '@/i18n/locales';
import { MAKER_URL, panelHref, ROUTES } from '@/lib/routes';
import { FooterTheme } from './footer-theme';
import { FooterStatus } from './footer/footer-status';
import { footGroups, supportLink } from './footer/links';
import { Maker, MAKER } from './footer/maker';
import { LangMenu } from './header-client';

const link = 'inline-flex min-h-11 items-center gap-1.5 text-ink no-underline underline-offset-4 hover:underline';

// The footer of the home page and every website page, in the page's own theme.
export async function SiteFooter({ locale }: { locale: TLocale }) {
  const t = await getTranslations({ locale, namespace: 'site.foot' });
  const foreign = (onlyEnglish?: boolean) => (onlyEnglish && locale !== 'en' ? 'en' : undefined);
  const support = supportLink(locale);
  return (
    <footer className="type-small relative border-t border-line bg-wall-hi text-ink">
      <div className="site-wrap">
        <div className="grid grid-cols-2 gap-x-5 gap-y-6 pt-10 pb-6 min-[600px]:grid-cols-3 min-[1200px]:grid-cols-5">
          {footGroups(locale).map((group) => (
            <nav key={group.id} aria-labelledby={`site-foot-${group.id}`} className="min-w-0">
              <h2 id={`site-foot-${group.id}`} className="type-small m-0 mb-1 font-bold">
                {t(`groups.${group.id}`)}
              </h2>
              <ul className="m-0 list-none p-0">
                {group.links.map((item) => (
                  <li key={item.id}>
                    <a
                      href={item.href}
                      hrefLang={foreign(item.english)}
                      className={link}
                      {...(item.external ? { rel: 'noopener', target: '_blank' } : {})}
                    >
                      {t(`links.${item.id}`)}
                      {item.external && (
                        <>
                          <ArrowUpRight className="size-4 flex-none" strokeWidth={1.75} aria-hidden="true" />
                          <span className="sr-only"> ({t('newTab')})</span>
                        </>
                      )}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line py-4">
          <div className="type-body me-auto">
            <FooterStatus
              href={support.href}
              hrefLang={foreign(support.english)}
              native={t('status.native')}
              fallback={t('status.fallback')}
            />
          </div>
          <FooterTheme
            label={t('theme.label')}
            names={{ system: t('theme.system'), light: t('theme.light'), dark: t('theme.dark') }}
          />
          <LangMenu locale={locale} label={t('language')} />
          <Button asChild variant="ghost">
            <a href={panelHref('feedback', locale)}>
              <MessageSquare className="size-5" strokeWidth={1.75} aria-hidden="true" />
              {t('feedback')}
            </a>
          </Button>
        </div>

        <p className="m-0 flex flex-wrap items-center gap-x-5 pb-5 text-ink-2">
          <span>{t('copyright', { year: String(new Date().getFullYear()) })}</span>
          <span>
            {t.rich('made', {
              heart: (chunks) => chunks,
              name: () => <Maker url={MAKER_URL} label={t('makerLink', { name: MAKER })} />,
            })}
          </span>
          <span>{t('cookies')}</span>
          <a href={ROUTES.rss} className={link}>
            {t('social.rss')}
          </a>
        </p>
      </div>
    </footer>
  );
}
