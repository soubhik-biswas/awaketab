'use client';

import { ExternalLink, RotateCcw, TriangleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { planDate, priceLabel, trialEnd, type TProPlan } from '@/lib/pro/plans';
import type { TSignInMethod } from '@/lib/pro/account';
import { BTNS, Facts, FlowLead, FlowTitle, Say, useOpenedAt } from './flow';

// The day the first payment is due, or how far away it is until the reader's clock is known.
export function useDueDay(): string {
  const t = useTranslations('proflow.daylight.pay');
  const now = useOpenedAt();
  return now === null ? t('later') : planDate(trialEnd(now));
}

export function Bill({ plan, via }: { plan: TProPlan; via?: TSignInMethod | null }) {
  const t = useTranslations('proflow.daylight.pay');
  const ts = useTranslations('account.daylight.signin');
  const price = priceLabel(plan);
  const day = useDueDay();
  return (
    <Facts
      className="mt-6 border-t border-line"
      items={[
        { name: t('plan'), value: t(`name.${plan}`) },
        ...(via ? [{ name: t('account'), value: ts('via', { via: ts(`who.${via}`) }) }] : []),
        { name: t('today'), value: '$0' },
        { name: day, value: price, note: t(`every.${plan}`, { price }) },
      ]}
    />
  );
}

export function PayClosed({
  plan,
  via,
  timerHref,
  focus = false,
  onPay,
}: {
  plan: TProPlan;
  via?: TSignInMethod | null;
  timerHref: string;
  focus?: boolean;
  onPay: () => void;
}) {
  const t = useTranslations('proflow.daylight.pay');
  return (
    <>
      <FlowTitle focus={focus}>{t('closed.h1')}</FlowTitle>
      <FlowLead>{t('closed.lead')}</FlowLead>
      <Bill plan={plan} via={via ?? null} />
      <div className={BTNS}>
        <Button type="button" size="md" onClick={onPay}>
          <ExternalLink aria-hidden="true" />
          {t('go')}
        </Button>
        <Button asChild variant="secondary" size="md">
          <a href={timerHref}>{t('timer')}</a>
        </Button>
      </div>
    </>
  );
}

export function PayFailed({ timerHref, onAgain }: { timerHref: string; onAgain: () => void }) {
  const t = useTranslations('proflow.daylight.pay');
  return (
    <>
      <FlowTitle>{t('failed.h1')}</FlowTitle>
      <FlowLead>{t('failed.lead')}</FlowLead>
      <Say icon={TriangleAlert} tone="blocked" title={t('failed.helpH')} className="mt-6">
        {t('failed.help')}
      </Say>
      <div className={BTNS}>
        <Button type="button" size="md" onClick={onAgain}>
          <RotateCcw aria-hidden="true" />
          {t('again')}
        </Button>
        <Button asChild variant="secondary" size="md">
          <a href={timerHref}>{t('timer')}</a>
        </Button>
      </div>
    </>
  );
}
