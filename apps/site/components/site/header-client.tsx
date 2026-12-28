'use client';

import { Check, Globe, Menu, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { usePathname } from '@/i18n/navigation';
import { LOCALE_META, LOCALES, localePath, type TLocale } from '@/i18n/locales';
import { clockText, localeDial } from '@/lib/clock-format';
import { cn } from '@/lib/utils';
import { useLocaleLinks } from './locale-links';

export interface INavLink {
  href: string;
  label: string;
}

// A link is the current page on its own address and the current section on every page below it.
const currentFor = (pathname: string, href: string): 'page' | 'true' | undefined =>
  pathname === href ? 'page' : pathname.startsWith(`${href}/`) ? 'true' : undefined;

export function NavLinks({
  links,
  label,
  hrefLang,
  className,
}: {
  links: readonly INavLink[];
  label: string;
  hrefLang?: string | undefined;
  className?: string;
}) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className={cn('ms-3 gap-0.5', className)}>
      {links.map((l) => (
        <a
          key={l.href}
          href={l.href}
          hrefLang={hrefLang}
          aria-current={currentFor(pathname, l.href)}
          className="inline-flex h-11 items-center rounded-key px-2.5 text-[17px] font-medium whitespace-nowrap text-ink no-underline decoration-1 underline-offset-[7px] hover:underline aria-[current]:font-bold aria-[current]:underline aria-[current]:decoration-2"
        >
          {l.label}
        </a>
      ))}
    </nav>
  );
}

// What a language row shows: a tick on the current one, the name in its own words and how it writes a time.
function LangRow({ locale, current }: { locale: TLocale; current: boolean }) {
  return (
    <>
      <span className="flex w-6 flex-none">
        {current && <Check className="size-5" strokeWidth={1.75} aria-hidden="true" />}
      </span>
      <span className="min-w-0 flex-1">{LOCALE_META[locale].label}</span>
      <span className="type-small text-ink-2" aria-hidden="true">
        {clockText(12, 26, locale, localeDial(locale))}
      </span>
    </>
  );
}

const langRow =
  'flex min-h-11 w-full items-center gap-2 rounded-key px-3 text-[17px] font-medium text-ink no-underline hover:bg-well aria-[current=true]:font-bold aria-checked:font-bold';

export function LangMenu({ locale, label, className }: { locale: TLocale; label: string; className?: string }) {
  const links = useLocaleLinks();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" aria-label={`${label}: ${LOCALE_META[locale].label}`} className={className}>
          <Globe className="size-5" strokeWidth={1.75} aria-hidden="true" />
          {LOCALE_META[locale].label}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[280px] rounded-panel p-2">
        {LOCALES.map((l) => (
          <DropdownMenuItem key={l} asChild className={langRow}>
            <a
              role="menuitemradio"
              aria-checked={l === locale}
              href={links[l] ?? localePath(l, '/')}
              lang={LOCALE_META[l].htmlLang}
              hrefLang={LOCALE_META[l].hreflang}
            >
              <LangRow locale={l} current={l === locale} />
            </a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// The phone menu: it opens in the page and pushes the page down, so nothing is ever covered.
export function MobileMenu({
  locale,
  links,
  openLabel,
  closeLabel,
  navLabel,
  languageLabel,
  start,
  signin,
  className,
}: {
  locale: TLocale;
  links: readonly INavLink[];
  openLabel: string;
  closeLabel: string;
  navLabel: string;
  languageLabel: string;
  start: INavLink;
  signin?: INavLink | undefined;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [langs, setLangs] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const targets = useLocaleLinks();
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const Icon = open ? X : Menu;
  return (
    <>
      <Button
        ref={button}
        variant="ghost"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen((was) => !was)}
        className={cn('-me-3 aria-expanded:bg-transparent aria-expanded:text-ink', className)}
      >
        <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
        {open ? closeLabel : openLabel}
      </Button>
      {open && (
        <div
          id={id}
          data-slot="site-menu"
          className={cn('basis-full animate-in pb-5 duration-(--time-panel) ease-out fade-in-0', className)}
        >
          <nav aria-label={navLabel}>
            <ul className="m-0 list-none p-0">
              {(signin ? [...links, signin] : links).map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    hrefLang={locale === 'en' ? undefined : 'en'}
                    aria-current={currentFor(pathname, l.href)}
                    className="group/row type-lead flex min-h-15 items-center justify-between gap-4 border-t border-line text-ink no-underline underline-offset-[7px] hover:underline aria-[current]:font-bold"
                  >
                    {l.label}
                    <span
                      aria-hidden="true"
                      className="hidden size-3 flex-none rounded-full bg-ink group-aria-[current]/row:block"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="grid gap-3 border-t border-line pt-3">
            <Button
              variant="ghost"
              aria-expanded={langs}
              aria-controls={langs ? `${id}-langs` : undefined}
              aria-label={`${languageLabel}: ${LOCALE_META[locale].label}`}
              onClick={() => setLangs((was) => !was)}
              className="-ms-3 justify-self-start aria-expanded:bg-transparent aria-expanded:text-ink"
            >
              <Globe className="size-5" strokeWidth={1.75} aria-hidden="true" />
              {LOCALE_META[locale].label}
            </Button>
            {langs && (
              <ul id={`${id}-langs`} aria-label={languageLabel} className="-mx-3 my-0 list-none p-0">
                {LOCALES.map((l) => (
                  <li key={l}>
                    <a
                      href={targets[l] ?? localePath(l, '/')}
                      lang={LOCALE_META[l].htmlLang}
                      hrefLang={LOCALE_META[l].hreflang}
                      aria-current={l === locale ? 'true' : undefined}
                      className={langRow}
                    >
                      <LangRow locale={l} current={l === locale} />
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <Button asChild size="md" className="w-full">
              <a href={start.href}>{start.label}</a>
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
