import { getTranslations } from 'next-intl/server';
import { Mark } from '@/components/brand/mark';
import { Button } from '@/components/ui/button';
import { localePath, type TLocale } from '@/i18n/locales';
import { PRO_ENABLED } from '@/lib/features';
import { ROUTES, toolHref } from '@/lib/routes';
import { LangMenu, MobileMenu, NavLinks, type INavLink } from './header-client';

// The links need more room in the longer languages, so those keep the Menu button for longer.
const ROOM = {
  short: { row: 'hidden min-[900px]:flex', chip: 'hidden min-[900px]:inline-flex', menu: 'min-[900px]:hidden' },
  long: { row: 'hidden min-[1160px]:flex', chip: 'hidden min-[1160px]:inline-flex', menu: 'min-[1160px]:hidden' },
} as const;
const SHORT: readonly TLocale[] = ['en', 'ja', 'zh'];

// The header of every website page. It has no background of its own, so a page's opening can run up behind it.
export async function SiteHeader({ locale }: { locale: TLocale }) {
  const t = await getTranslations({ locale, namespace: 'site' });
  const tf = await getTranslations({ locale, namespace: 'footer' });
  const th = await getTranslations({ locale, namespace: 'header' });
  const links: INavLink[] = [
    { href: ROUTES.useCases, label: t('nav.uses') },
    { href: ROUTES.guides, label: t('nav.guides') },
    { href: ROUTES.support, label: t('nav.support') },
    { href: ROUTES.help, label: t('nav.help') },
    ...(PRO_ENABLED ? [{ href: ROUTES.pro, label: t('nav.pro') }] : []),
  ];
  const signin: INavLink | undefined = PRO_ENABLED ? { href: ROUTES.signin, label: t('signin') } : undefined;
  const start: INavLink = { href: toolHref(locale), label: t('cta._') };
  const target = locale === 'en' ? undefined : 'en';
  const room = ROOM[!PRO_ENABLED && SHORT.includes(locale) ? 'short' : 'long'];
  return (
    <header className="relative z-(--z-controls) text-ink has-[[data-slot=site-menu]]:border-b has-[[data-slot=site-menu]]:border-line has-[[data-slot=site-menu]]:bg-sheet">
      <div className="site-wrap flex flex-wrap items-center gap-x-2">
        <a
          href={localePath(locale, '/')}
          aria-label={th('home')}
          className="my-3.5 inline-flex min-h-11 items-center gap-2.5 text-ink no-underline"
        >
          <Mark size={26} tone="auto" lampState="off" label="" />
          <span className="text-[21px] leading-none font-bold tracking-[-0.02em]">
            Awake<span className="font-medium">Tab</span>
          </span>
        </a>
        <NavLinks links={links} label={t('nav.label')} hrefLang={target} className={room.row} />
        <span className="flex-1" />
        <LangMenu locale={locale} label={tf('language._')} className={room.chip} />
        {signin ? (
          <Button asChild variant="ghost" className={room.chip}>
            <a href={signin.href} hrefLang={target}>
              {signin.label}
            </a>
          </Button>
        ) : null}
        <Button asChild variant="secondary" className="hidden min-[600px]:inline-flex">
          <a href={start.href}>{start.label}</a>
        </Button>
        <MobileMenu
          locale={locale}
          links={links}
          signin={signin}
          start={start}
          openLabel={t('daylight.frame.menu')}
          closeLabel={t('daylight.frame.close')}
          navLabel={t('nav.label')}
          languageLabel={tf('language._')}
          className={room.menu}
        />
      </div>
    </header>
  );
}
