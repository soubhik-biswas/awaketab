'use client';

import { Info } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { BTNS, FlowFrame, FlowLead, FlowTitle, Say } from '@/components/pro/flow';
import { Button } from '@/components/ui/button';
import { fetchAuthStatus, signOutEverywhere } from '@/lib/auth/client';
import type { IAuthStatus } from '@/lib/auth/shared';
import { forgetAccount, type TSignInMethod } from '@/lib/pro/account';
import { syncAccount } from '@/lib/pro/session';
import { toolHref } from '@/lib/routes';
import { noteFromQuery, SignInButtons, type ISignInNote } from './sign-in-buttons';

// Until the server answers, every way in is offered; a missing one then says so when pressed.
const UNKNOWN: IAuthStatus = { ready: true, google: true, github: true, passkey: true };

// /signin, and /signin/expired for a session that ran out: the sign-in step alone, without steps or a plan.
export function SignIn({ expired = false }: { expired?: boolean }) {
  const t = useTranslations('account.daylight.signin');
  const [status, setStatus] = useState<IAuthStatus>(UNKNOWN);
  const [via, setVia] = useState<TSignInMethod | null>(null);
  const [fresh, setFresh] = useState(false);
  const [note, setNote] = useState<ISignInNote | null>(null);

  const check = () =>
    void syncAccount().then((result) => {
      setVia(result.state === 'signed-out' ? null : (result.account?.method ?? null));
    });

  useEffect(() => {
    void fetchAuthStatus().then((next) => {
      if (next) setStatus(next);
    });
    const back = noteFromQuery(new URLSearchParams(window.location.search));
    if (back) {
      setNote(back);
      history.replaceState(null, '', window.location.pathname);
    }
    check();
  }, []);

  const signOut = async () => {
    await signOutEverywhere();
    forgetAccount();
    setVia(null);
  };

  if (via)
    return (
      <FlowFrame timerHref={toolHref()}>
        <div role="status">
          <FlowTitle key="done" focus={fresh}>
            {t('done.h1')}
          </FlowTitle>
          <FlowLead>{t('done.lead', { via: t(`who.${via}`) })}</FlowLead>
        </div>
        <div className={BTNS}>
          <Button asChild size="md">
            <a href={toolHref()}>{t('done.back')}</a>
          </Button>
          <Button asChild variant="secondary" size="md">
            <a href="/pro/manage">{t('done.screens')}</a>
          </Button>
          <Button type="button" variant="ghost" onClick={() => void signOut()}>
            {t('done.out')}
          </Button>
        </div>
      </FlowFrame>
    );

  return (
    <FlowFrame timerHref={toolHref()}>
      <FlowTitle key="signin">{t('h1')}</FlowTitle>
      <FlowLead>{t('lead')}</FlowLead>
      {expired && !note ? (
        <Say icon={Info} tone="info" title={t('expired.h')} className="mt-6">
          {t('expired.d')}
        </Say>
      ) : null}
      <SignInButtons
        key={note ? 'back' : 'new'}
        status={status}
        callbackURL="/signin"
        initialNote={note}
        onSigned={() => {
          setFresh(true);
          check();
        }}
      />
    </FlowFrame>
  );
}
