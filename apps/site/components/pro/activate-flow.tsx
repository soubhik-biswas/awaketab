'use client';

import { Copy, RotateCcw, WifiOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { deviceLabel } from '@/lib/pro/device';
import { takeHandover } from '@/lib/pro/flow';
import {
  activateLicense,
  deviceId,
  lookupCheckoutKey,
  normaliseLicenseKey,
  renewsAt,
  type TActivateResult,
} from '@/lib/pro/license';
import { isTrialPeriod, MAX_DEVICES, planDate, priceLabel } from '@/lib/pro/plans';
import { BTNS, Facts, FlowFrame, FlowLead, FlowTitle, Say, TEXT_LINK, type IFact } from './flow';
import { KeyForm } from './key-form';
import { PayClosed, PayFailed } from './pay-views';

type TView = 'key' | 'waiting' | 'slow' | 'done' | 'failed' | 'closed' | 'ext';

interface IDone {
  count: number;
  end: number | null;
  trial: boolean;
}

const ERRORS = new Set(['invalid_key', 'activation_limit', 'revoked', 'polar_unavailable', 'offline', 'bad_token']);
const ERROR_OF: Record<string, string> = {
  bad_request: 'invalid_key',
  refunded: 'revoked',
  rate_limited: 'polar_unavailable',
};
const errorOf = (code: string): string => (ERRORS.has(code) ? code : (ERROR_OF[code] ?? 'invalid_key'));

// Asked every three seconds, not two: the licence API answers ten requests a minute, and "Check again" needs some.
const ASK_MS = 3000;
const ASKS = 6;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const notReady = (error?: string) => error === 'polar_unavailable' || error === 'rate_limited';

async function untilReady<T extends { ok: boolean; error?: string }>(ask: () => Promise<T>): Promise<T> {
  let result = await ask();
  for (let i = 0; i < ASKS && notReady(result.error); i += 1) {
    await wait(ASK_MS);
    result = await ask();
  }
  return result;
}

const thisScreen = () => ({ deviceId: deviceId(), deviceLabel: deviceLabel() || 'Browser' });

// /pro/activate: where Polar returns, and where a licence key from the receipt turns Pro on by hand.
export function ActivateFlow({
  timerHref,
  manageHref,
  checkoutHref,
  plansHref,
}: {
  timerHref: string;
  manageHref: string;
  checkoutHref: string;
  plansHref: string;
}) {
  const t = useTranslations('proflow.daylight');
  const ta = useTranslations('proflow.activate');
  const [view, setView] = useState<TView>('key');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const [done, setDone] = useState<IDone | null>(null);
  const [shown, setShown] = useState('');
  const [copied, setCopied] = useState(false);
  const [ext, setExt] = useState(false);
  const [bought, setBought] = useState(false);
  const checkoutId = useRef<string | null>(null);

  const finish = useCallback((result: Extract<TActivateResult, { ok: true }>, fromCheckout: boolean) => {
    const end = renewsAt(result);
    setDone({
      count: Math.max(1, result.activations.length),
      end,
      trial: fromCheckout && end !== null && isTrialPeriod(end, Date.now()),
    });
    setView('done');
  }, []);

  const fromCheckout = useCallback(
    async (id: string) => {
      setOffline(false);
      setView('waiting');
      const result = await untilReady(() => activateLicense({ checkoutId: id, ...thisScreen() }));
      if (result.ok) finish(result, true);
      else if (notReady(result.error) || result.error === 'offline') {
        setOffline(result.error === 'offline');
        setView('slow');
      } else if (result.error === 'invalid_key') setView('failed');
      else {
        setError(errorOf(result.error));
        setView('key');
      }
    },
    [finish],
  );

  const forExtension = useCallback(async (id: string) => {
    setBusy(true);
    const result = await untilReady(() => lookupCheckoutKey(id));
    setBusy(false);
    if (result.ok) {
      setShown(result.key);
      setView('ext');
    } else setError(errorOf(result.error));
  }, []);

  useEffect(() => {
    takeHandover();
    const params = new URLSearchParams(window.location.search);
    const id = params.get('checkout_id');
    const direct = params.get('checkout');
    const isExt = params.get('ext') === '1';
    checkoutId.current = id;
    setExt(isExt);
    setBought(id !== null || direct !== null);
    if (isExt) {
      if (id) void forExtension(id);
    } else if (direct === 'cancelled') setView('closed');
    else if (direct === 'failed') setView('failed');
    else if (direct === 'help') setView('slow');
    else if (id) void fromCheckout(id);
  }, [fromCheckout, forExtension]);

  const onKey = async (raw: string) => {
    const typed = normaliseLicenseKey(raw);
    if (!typed) {
      setError('invalid_key');
      return;
    }
    if (ext) {
      setShown(typed);
      setView('ext');
      return;
    }
    setBusy(true);
    const result = await activateLicense({ key: typed, ...thisScreen() });
    setBusy(false);
    if (result.ok) finish(result, false);
    else setError(errorOf(result.error));
  };

  const copy = () => {
    void navigator.clipboard.writeText(shown).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      },
      () => undefined,
    );
  };

  const again = () => {
    if (checkoutId.current) void fromCheckout(checkoutId.current);
    else setView('key');
  };

  const pay = () => window.location.assign(`${checkoutHref}#pay`);
  const onEdit = () => setError(null);

  if (view === 'failed' || view === 'closed')
    return (
      <FlowFrame step={2} foot={t('pay.polar')} timerHref={timerHref}>
        {view === 'failed' ? (
          <PayFailed timerHref={timerHref} onAgain={pay} />
        ) : (
          <PayClosed plan="yearly" timerHref={timerHref} onPay={pay} />
        )}
      </FlowFrame>
    );

  if (view === 'ext')
    return (
      <FlowFrame timerHref={timerHref}>
        <FlowTitle key="ext" focus>
          {ta('ext.title')}
        </FlowTitle>
        <FlowLead>{ta('ext._')}</FlowLead>
        <div className="mt-6 flex flex-wrap gap-2">
          <Input readOnly value={shown} aria-label={ta('ext.title')} className="h-14 w-auto min-w-0 flex-[1_1_200px]" />
          <Button type="button" variant="secondary" size="md" onClick={copy}>
            <Copy aria-hidden="true" />
            <span aria-live="polite">{copied ? ta('copied') : ta('copy')}</span>
          </Button>
        </div>
        <p className="m-0 mt-3 type-small text-ink-2">{ta('ext.note')}</p>
        <div className={BTNS}>
          <Button type="button" variant="ghost" onClick={() => setView('key')}>
            {ta('reset')}
          </Button>
        </div>
      </FlowFrame>
    );

  // One frame for the rest, so the house stays in place and its first screen lights up when Pro turns on.
  return (
    <FlowFrame
      step={bought ? (view === 'done' ? 4 : 3) : undefined}
      house={view === 'done' ? 'first' : 'none'}
      timerHref={timerHref}
    >
      {view === 'waiting' ? (
        <>
          <div role="status">
            <FlowTitle key="waiting">{t('on.waiting.h1')}</FlowTitle>
            <FlowLead>{t('on.waiting.lead')}</FlowLead>
          </div>
          <div className="mt-6 flex items-center gap-4 border-y border-line py-5 leading-[1.4]">
            <Spinner />
            <span>{t('on.waiting.now')}</span>
          </div>
        </>
      ) : view === 'slow' ? (
        <>
          <FlowTitle key="slow" focus>
            {t('on.slow.h1')}
          </FlowTitle>
          <FlowLead>{t('on.slow.lead')}</FlowLead>
          {offline ? (
            <Say icon={WifiOff} tone="info" title={t('on.offline.h')} className="mt-6">
              {t('on.offline.d')}
            </Say>
          ) : null}
          <div className={BTNS}>
            <Button type="button" size="md" onClick={again}>
              <RotateCcw aria-hidden="true" />
              {t('on.slow.again')}
            </Button>
            <Button asChild variant="secondary" size="md">
              <a href={timerHref}>{t('pay.timer')}</a>
            </Button>
          </div>
          <KeyForm
            label={t('key.or')}
            button={t('key.go')}
            help={t('key.help')}
            busy={busy}
            error={error}
            manageHref={manageHref}
            onKey={(key) => void onKey(key)}
            onEdit={onEdit}
          />
        </>
      ) : view === 'done' && done ? (
        <Done done={done} timerHref={timerHref} manageHref={manageHref} />
      ) : (
        <>
          <FlowTitle key="key">{ext ? ta('ext.title') : t('key.h1')}</FlowTitle>
          <FlowLead>{ext ? ta('ext.lead') : t('key.lead', { max: MAX_DEVICES })}</FlowLead>
          <KeyForm
            label={ta('label')}
            button={ext ? ta('ext.submit') : t('key.go')}
            help={ext ? ta('hint.ext') : t('key.help')}
            main
            busy={busy}
            error={error}
            manageHref={manageHref}
            onKey={(key) => void onKey(key)}
            onEdit={onEdit}
          />
          <p className="m-0 mt-4">
            <a href={plansHref} className={`${TEXT_LINK} inline-flex min-h-11 items-center`}>
              {t('key.none')}
            </a>
          </p>
        </>
      )}
    </FlowFrame>
  );
}

function Done({ done, timerHref, manageHref }: { done: IDone; timerHref: string; manageHref: string }) {
  const t = useTranslations('proflow.daylight.on.done');
  const facts: IFact[] = [];
  if (done.end !== null) facts.push({ name: t(done.trial ? 'free' : 'period'), value: planDate(done.end) });
  if (done.trial)
    facts.push({ name: t('then'), value: t('price', { price: priceLabel('yearly') }), note: t('unless') });
  return (
    <>
      <FlowTitle key="done" focus>
        {t('h1')}
      </FlowTitle>
      <FlowLead>
        {done.count === 1 ? t('first', { max: MAX_DEVICES }) : t('nth', { n: done.count, max: MAX_DEVICES })}{' '}
        {t('next')}
      </FlowLead>
      {facts.length > 0 ? <Facts items={facts} className="mt-6 border-t border-line" /> : null}
      <div className={BTNS}>
        <Button asChild size="lg">
          <a href={timerHref}>{t('back')}</a>
        </Button>
        <Button asChild variant="secondary" size="lg">
          <a href={manageHref}>{t('screens')}</a>
        </Button>
      </div>
    </>
  );
}
