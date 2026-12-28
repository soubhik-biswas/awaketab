'use client';

import { ExternalLink } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { connectPro } from '@/lib/pro/client';
import { portalUrl } from '@/lib/pro/plans';
import { toolHref } from '@/lib/routes';
import { usePro } from '@/lib/tool/pro';
import { BTNS, FlowFrame, FlowLead, FlowTitle } from './flow';
import { LapseNote } from './lapse';
import { ScreenList } from './screen-list';

// /pro/manage: the screens that share this Pro, with the same list as the panel in the timer.
export function ManageDevices({ activateHref, plansHref }: { activateHref: string; plansHref: string }) {
  const t = useTranslations('proflow.daylight');
  const { list, license } = usePro();
  useEffect(() => connectPro(), []);

  if (list === 'none')
    return (
      <FlowFrame timerHref={toolHref()}>
        <FlowTitle key="none">{t('none.h')}</FlowTitle>
        <FlowLead>{t('none.d')}</FlowLead>
        <div className={BTNS}>
          <Button asChild size="md">
            <a href={activateHref}>{t('none.key')}</a>
          </Button>
          <Button asChild variant="secondary" size="md">
            <a href={plansHref}>{t('none.about')}</a>
          </Button>
        </div>
      </FlowFrame>
    );

  return (
    <FlowFrame timerHref={toolHref()}>
      <FlowTitle key="list">{t('screens.h1')}</FlowTitle>
      <FlowLead>{t('screens.lead')}</FlowLead>
      <div className="mt-6">
        <LapseNote license={license} />
        <ScreenList here={null} />
      </div>
      <div className={BTNS}>
        <Button asChild variant="secondary" size="md">
          <a href={portalUrl()} target="_blank" rel="noopener">
            <ExternalLink aria-hidden="true" />
            {t('screens.billing')}
            <span className="sr-only">{t('newTab')}</span>
          </a>
        </Button>
      </div>
    </FlowFrame>
  );
}
