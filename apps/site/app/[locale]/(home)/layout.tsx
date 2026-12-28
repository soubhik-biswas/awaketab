import type { ReactNode } from 'react';
import { SiteShell } from '@/components/site/site-shell';
import { Tool } from '@/components/tool';
import type { TLocale } from '@/i18n/locales';
import { localeParam } from '@/lib/seo';
import { TOOL_LANGS, type TToolLang } from '@/lib/tool/strings';

const toolLang = (locale: TLocale): TToolLang => TOOL_LANGS.find((l) => l === locale) ?? 'en';

// The home page is the timer: one screen-high frame first, then the story and the footer. The small viewport height
// keeps the frame still while a phone's browser bars slide away on scroll.
export default async function HomeLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const locale = await localeParam(params);
  return (
    <SiteShell
      locale={locale}
      top={
        <div className="relative h-svh overflow-hidden">
          <Tool lang={toolLang(locale)} className="h-full" />
        </div>
      }
    >
      {children}
    </SiteShell>
  );
}
