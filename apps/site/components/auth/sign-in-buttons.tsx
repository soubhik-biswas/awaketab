'use client';

import { Github, Info, KeyRound, TriangleAlert, WifiOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Say, TEXT_LINK } from '@/components/pro/flow';
import { Button } from '@/components/ui/button';
import { signInWith, signInWithPasskey, type TSignInResult } from '@/lib/auth/client';
import { SIGN_IN_METHODS, type IAuthStatus, type TSignInMethod } from '@/lib/auth/shared';
import { pendingMethod, rememberMethod } from '@/lib/pro/session';

export interface ISignInNote {
  kind: 'cancelled' | 'failed' | 'unset' | 'offline';
  method: TSignInMethod | null;
}

const CANCELLED = new Set(['cancelled', 'access_denied', 'user_cancelled']);

// Google and GitHub come back with ?error=. Only a refusal the person made themselves reads as cancelled.
export function noteFromQuery(query: URLSearchParams): ISignInNote | null {
  const errors = query.getAll('error');
  if (errors.length === 0) return null;
  return { kind: errors.every((e) => CANCELLED.has(e)) ? 'cancelled' : 'failed', method: pendingMethod() };
}

function subscribeOnline(cb: () => void) {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => {
    window.removeEventListener('online', cb);
    window.removeEventListener('offline', cb);
  };
}

const useOnline = () =>
  useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );

// The three ways in, equal in weight. A provider without keys says so instead of sending the person somewhere that
// fails, and being offline rests the buttons until the connection returns.
export function SignInButtons({
  status,
  callbackURL,
  initialNote = null,
  onSigned,
}: {
  status: IAuthStatus;
  callbackURL: string;
  initialNote?: ISignInNote | null;
  onSigned: () => void;
}) {
  const t = useTranslations('account.daylight.signin');
  const online = useOnline();
  const [note, setNote] = useState<ISignInNote | null>(initialNote);
  const [busy, setBusy] = useState<TSignInMethod | null>(null);
  // Each press gets a number, so an answer that arrives after Cancel is ignored.
  const press = useRef(0);

  useEffect(() => {
    // Back from the provider's page with the browser's Back button: this page is shown as it was left.
    const onShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      press.current += 1;
      setBusy(null);
      setNote({ kind: 'cancelled', method: pendingMethod() });
    };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  const settle = (id: number, method: TSignInMethod, result: TSignInResult) => {
    // A finished sign-in counts even after Cancel: the person is signed in.
    if (result === 'signed') {
      setBusy(null);
      setNote(null);
      onSigned();
      return;
    }
    if (id !== press.current || result === 'redirecting') return;
    setBusy(null);
    setNote({ kind: result === 'unavailable' ? 'failed' : result, method });
  };

  const go = (method: TSignInMethod, create = false) => {
    if (busy) return;
    if (!status[method]) {
      setNote({ kind: 'unset', method });
      return;
    }
    press.current += 1;
    const id = press.current;
    setNote(null);
    setBusy(method);
    rememberMethod(method);
    const answer = method === 'passkey' ? signInWithPasskey(create) : signInWith(method, callbackURL);
    void answer.then((result) => settle(id, method, result));
  };

  const cancel = () => {
    press.current += 1;
    window.stop();
    pendingMethod();
    setBusy(null);
    setNote({ kind: 'cancelled', method: busy });
  };

  const who = (method: TSignInMethod | null) => (method ? t(`the.${method}`) : t('the.any'));
  const shown = online ? note : { kind: 'offline' as const, method: null };

  return (
    <>
      {shown ? (
        <Say
          icon={shown.kind === 'offline' ? WifiOff : shown.kind === 'cancelled' ? Info : TriangleAlert}
          tone={shown.kind === 'failed' ? 'blocked' : 'info'}
          title={t(`${shown.kind}.h`, { who: who(shown.method) })}
          className="mt-6"
        >
          {t(`${shown.kind}.d`)}
        </Say>
      ) : null}
      <div className="mt-7 grid max-w-[420px] gap-3">
        {SIGN_IN_METHODS.map((method) => (
          <Button
            key={method}
            type="button"
            variant="secondary"
            size="md"
            loading={busy === method}
            disabled={!online || (busy !== null && busy !== method)}
            onClick={() => go(method)}
          >
            {method === 'github' ? <Github aria-hidden="true" /> : null}
            {method === 'passkey' ? <KeyRound aria-hidden="true" /> : null}
            {busy === method ? t('waiting', { who: t(`who.${method}`) }) : t(`with.${method}`)}
          </Button>
        ))}
      </div>
      {busy ? (
        <div className="mt-5 flex max-w-[420px] items-center justify-between gap-4">
          <p role="status" className="m-0 type-small">
            {t(busy === 'passkey' ? 'finish.passkey' : 'finish.away', { who: t(`who.${busy}`) })}
          </p>
          <Button type="button" variant="ghost" onClick={cancel}>
            {t('cancel')}
          </Button>
        </div>
      ) : (
        <p className="m-0 mt-5 type-small text-ink-2">
          {t('sameWay')}{' '}
          {online && status.passkey ? (
            <>
              {t('noPasskey')}{' '}
              <button
                type="button"
                className={`${TEXT_LINK} inline cursor-pointer border-0 bg-transparent p-0 font-medium`}
                onClick={() => go('passkey', true)}
              >
                {t('create')}
              </button>
            </>
          ) : null}
        </p>
      )}
    </>
  );
}
