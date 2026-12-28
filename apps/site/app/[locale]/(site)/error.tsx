'use client';

import { RotateCcw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useEffect, useTransition } from 'react';
import { Opening } from '@/components/site/page-hero';
import { FocusHeading } from '@/components/site/system-client';
import { Button } from '@/components/ui/button';
import type { TLocale } from '@/i18n/locales';
import { panelHref, toolHref } from '@/lib/routes';
import { cn } from '@/lib/utils';

const SLATS = 9;
const LOOSE = 5;

// The server-error page: one blind has come loose. "Try again" asks the server for the part that failed once more.
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations('site');
  const locale = useLocale() as TLocale;
  const router = useRouter();
  const [trying, startTrying] = useTransition();
  useEffect(() => {
    document.title = `${t('sys.error.h1').replace(/\.$/u, '')} · AwakeTab`;
  }, [error, t]);
  const retry = () =>
    startTrying(() => {
      router.refresh();
      reset();
    });
  return (
    <div className="at-page" data-bare>
      <Opening>
        <div className="grid min-h-[calc(100svh-var(--site-head,72px))] content-center gap-10 pt-4 pb-12 min-[1000px]:grid-cols-2 min-[1000px]:items-center min-[1000px]:gap-24">
          <div className="grid gap-6">
            <FocusHeading>{t('sys.error.h1')}</FocusHeading>
            <p className="m-0 at-lead">{t('sys.error.short')}</p>
            <div className="flex flex-wrap gap-3">
              <Button type="button" size="lg" className="w-full min-[600px]:w-auto" loading={trying} onClick={retry}>
                <RotateCcw aria-hidden="true" />
                {t('sys.retry')}
              </Button>
              <Button asChild variant="secondary" size="lg" className="w-full min-[600px]:w-auto">
                <a href={toolHref(locale)}>{t('cta._')}</a>
              </Button>
            </div>
            <p className="m-0 max-w-[52ch] type-small">
              {t.rich('sys.error.note', {
                feedback: (chunks) => (
                  <a href={panelHref('feedback', locale)} className="at-link">
                    {chunks}
                  </a>
                ),
              })}
            </p>
          </div>
          <div aria-hidden="true" className="-order-1 grid gap-3 px-2 min-[1000px]:order-none min-[1000px]:gap-5">
            {Array.from({ length: SLATS }, (_, i) => (
              <i
                key={i}
                className={cn(
                  'h-4 bg-sun shadow-e1 min-[1000px]:h-6 [.oled_&]:bg-transparent [.oled_&]:inset-ring [.oled_&]:inset-ring-edge',
                  i === LOOSE && 'relative z-1 origin-left rotate-9',
                )}
              />
            ))}
          </div>
        </div>
      </Opening>
    </div>
  );
}
