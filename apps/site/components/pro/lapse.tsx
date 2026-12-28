'use client';

import { ExternalLink, TriangleAlert } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { isLocale } from '@/i18n/locales';
import { planDate, portalUrl } from '@/lib/pro/plans';
import type { IProLicense } from '@/lib/tool/pro';
import { Say } from './flow';

// A renewal that did not go through: how long Pro still works, or when it ended, and the one place to fix it.
export function LapseNote({ license }: { license: IProLicense | null }) {
  const t = useTranslations('proflow.daylight');
  const locale = useLocale();
  if (!license?.lapse) return null;
  const date = planDate(license.until, isLocale(locale) ? locale : 'en');
  return (
    <div className="my-4 grid gap-3">
      <Say icon={TriangleAlert} tone="paused" title={t(`lapse.${license.lapse}.h`, { date })}>
        {t(`lapse.${license.lapse}.d`)}
      </Say>
      <Button asChild size="md">
        <a href={portalUrl()} target="_blank" rel="noopener">
          <ExternalLink aria-hidden="true" />
          {t('lapse.fix')}
          <span className="sr-only">{t('newTab')}</span>
        </a>
      </Button>
    </div>
  );
}
