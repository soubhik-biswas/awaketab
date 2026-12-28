'use client';

import { Info } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useGlance } from '@/components/tool/context';
import { Button } from '@/components/ui/button';
import { PRO_ENABLED } from '@/lib/features';
import { ROUTES } from '@/lib/routes';
import { pro } from '@/lib/tool/pro';
import { Say } from './flow';

// The account in Settings: signed out, signed in or a session that ran out. Nothing at all while Pro is off.
export function AccountCard() {
  const g = useGlance();
  const t = useTranslations('account.daylight.card');
  if (!PRO_ENABLED) return null;
  const { account, expired, isPro, list, devices, maxDevices } = g.pro;
  const id = 'account-card';
  return (
    <section aria-labelledby={id} className="border-y border-line pt-4 pb-5">
      <h3 id={id} className="m-0 type-subhead">
        {t('title')}
      </h3>
      {account ? (
        <>
          <p className="m-0 mt-1 mb-3 leading-[1.45]">
            {t('in', { via: t(`via.${account.method}`) })}{' '}
            {isPro ? (list === 'ready' ? t('proOn', { n: devices.length, max: maxDevices }) : t('pro')) : t('free')}
          </p>
          <div className="flex flex-wrap gap-2">
            {isPro ? (
              <>
                <Button type="button" variant="secondary" onClick={() => g.a.open('devices')}>
                  {t('screens')}
                </Button>
                <Button type="button" variant="secondary" onClick={() => g.a.open('plan')}>
                  {t('plan')}
                </Button>
              </>
            ) : (
              <Button type="button" variant="secondary" onClick={() => g.a.open('pro')}>
                {t('about')}
              </Button>
            )}
            <Button type="button" variant="ghost" onClick={() => void pro.signOut()}>
              {t('out')}
            </Button>
          </div>
        </>
      ) : (
        <>
          {expired ? (
            <Say icon={Info} tone="info" title={t('expired.h')} className="my-3">
              {t('expired.d')}
            </Say>
          ) : (
            <p className="m-0 mt-1 mb-3 leading-[1.45]">{t('none')}</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="secondary">
              <a href={expired ? ROUTES.expired : ROUTES.signin}>{t(expired ? 'again' : 'signIn')}</a>
            </Button>
            {isPro ? (
              <Button type="button" variant="secondary" onClick={() => g.a.open('plan')}>
                {t('plan')}
              </Button>
            ) : (
              <Button type="button" variant="ghost" onClick={() => g.a.open('pro')}>
                {t('about')}
              </Button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
