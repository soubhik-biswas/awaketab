'use client';

import { ExternalLink, TriangleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { noteFromQuery, SignInButtons, type ISignInNote } from '@/components/auth/sign-in-buttons';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Spinner } from '@/components/ui/spinner';
import { fetchAuthStatus } from '@/lib/auth/client';
import type { IAuthStatus } from '@/lib/auth/shared';
import type { TSignInMethod } from '@/lib/pro/account';
import {
  CHECKOUT_STEPS,
  checkoutUrl,
  markHandover,
  STEP_INDEX,
  takeHandover,
  type TCheckoutStep,
} from '@/lib/pro/flow';
import { hasPrice, planOf, priceLabel, TRIAL_DAYS, type TProPlan } from '@/lib/pro/plans';
import { syncAccount } from '@/lib/pro/session';
import { cn } from '@/lib/utils';
import { BTNS, Facts, FlowFrame, FlowLead, FlowTitle, NoPrice, Say } from './flow';
import { Bill, PayClosed, useDueDay } from './pay-views';

const UNKNOWN: IAuthStatus = { ready: true, google: true, github: true, passkey: true };
const PLANS: readonly TProPlan[] = ['yearly', 'monthly'];
const HANDOVER_MS = 1000;

type TPay = 'check' | 'waiting' | 'closed';

function Summary({ plan }: { plan: TProPlan }) {
  const t = useTranslations('proflow.daylight.pay');
  const day = useDueDay();
  const price = priceLabel(plan);
  return (
    <aside
      aria-label={t('summary')}
      className="border-t-2 border-ink pt-6 min-[900px]:border-s min-[900px]:border-t-0 min-[900px]:border-line min-[900px]:ps-8 min-[900px]:pt-0"
    >
      <h2 className="m-0 type-subhead">{t(`full.${plan}`)}</h2>
      <Facts
        className="mt-2 mb-4"
        items={[
          { name: t('today'), value: '$0' },
          { name: day, value: price, note: t(`then.${plan}`, { price }) },
        ]}
      />
      <p className="m-0 type-small text-ink-2">{t('cancelBefore', { date: day })}</p>
    </aside>
  );
}

function PlanChoice({ plan, onChoose }: { plan: TProPlan; onChoose: (plan: TProPlan) => void }) {
  const t = useTranslations('proflow.daylight.plan');
  const day = useDueDay();
  return (
    <RadioGroup
      value={plan}
      onValueChange={(v) => onChoose(planOf(v))}
      aria-label={t('label')}
      className="mt-6 flex flex-col gap-0 border-b border-line"
    >
      {PLANS.map((p) => {
        const sold = hasPrice(p);
        const price = priceLabel(p);
        return (
          <label
            key={p}
            className={cn(
              'flex min-h-24 items-center gap-4 border-t border-line py-4',
              sold ? 'cursor-pointer' : 'cursor-not-allowed',
            )}
          >
            <RadioGroupItem value={p} disabled={!sold} aria-describedby={`plan-${p}`} />
            <span className="min-w-0 flex-1 leading-[1.35]">
              <span className={cn('block type-lead leading-[1.35]', sold ? 'font-semibold' : 'text-ink-2')}>
                {t(p)}
              </span>
              <span id={`plan-${p}`} className="block type-small text-ink-2">
                {sold ? t(`${p}D`, { price, date: day }) : t('notYet')}
              </span>
            </span>
            <span className="min-w-16 text-end text-[30px] leading-[1.1] font-semibold tracking-[-0.02em]">
              {sold ? price : <NoPrice />}
              {sold ? <span className="block type-small text-ink-2">{t(`${p}Unit`)}</span> : null}
            </span>
          </label>
        );
      })}
    </RadioGroup>
  );
}

// /pro/checkout: plan, sign in, pay. The sign-in step is skipped when signed in or when sign-in is not set up.
export function CheckoutFlow({ backHref }: { backHref: string }) {
  const t = useTranslations('proflow.daylight');
  const ts = useTranslations('account.daylight.signin');
  const [step, setStep] = useState<TCheckoutStep>('plans');
  const [moved, setMoved] = useState(false);
  const [plan, setPlan] = useState<TProPlan>('yearly');
  const [status, setStatus] = useState<IAuthStatus>(UNKNOWN);
  const [via, setVia] = useState<TSignInMethod | null>(null);
  const [note, setNote] = useState<ISignInNote | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [pay, setPay] = useState<TPay>('check');
  const known = useRef({ signed: false, ready: true });
  const left = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const go = useCallback((next: TCheckoutStep, focus = true) => {
    // Paying needs an account when sign-in exists; anything that skips ahead without one lands on the sign-in step.
    const target = next === 'account' && (known.current.signed || !known.current.ready) ? 'pay' : next;
    const final = target === 'pay' && !known.current.signed && known.current.ready ? 'account' : target;
    setStep(final);
    if (focus) setMoved(true);
    if (window.location.hash.slice(1) !== final)
      history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${final}`);
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    const start = url.hash.slice(1) as TCheckoutStep;
    const refused = url.searchParams.get('checkout') === 'unavailable';
    left.current ||= takeHandover();
    setPlan(planOf(url.searchParams.get('plan')));
    setUnavailable(refused);
    if (left.current && !refused) setPay('closed');
    const back = noteFromQuery(url.searchParams);
    if (back) {
      setNote(back);
      url.searchParams.delete('error');
      url.searchParams.delete('error_description');
      history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
    }
    void Promise.all([fetchAuthStatus(), syncAccount()]).then(([auth, account]) => {
      if (auth) setStatus(auth);
      const who = account.state === 'signed-out' ? null : account.account;
      known.current = { signed: who !== null, ready: auth ? auth.ready : true };
      setVia(who?.method ?? null);
      go(CHECKOUT_STEPS.includes(start) ? start : 'plans', false);
    });
  }, [go]);

  // The browser's Back button can bring this page back exactly as it was left, still handing over.
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted && takeHandover()) setPay('closed');
    };
    window.addEventListener('pageshow', onShow);
    return () => {
      window.removeEventListener('pageshow', onShow);
      clearTimeout(timer.current);
    };
  }, []);

  const choose = (next: TProPlan) => {
    setPlan(next);
    const q = new URLSearchParams(window.location.search);
    q.set('plan', next);
    history.replaceState(null, '', `${window.location.pathname}?${q.toString()}${window.location.hash}`);
  };

  const onSigned = () => {
    known.current.signed = true;
    void syncAccount().then((account) => {
      if (account.state === 'signed-in') setVia(account.account.method);
      go('pay');
    });
  };

  const handOver = () => {
    setMoved(true);
    setUnavailable(false);
    setPay('waiting');
    markHandover();
    timer.current = setTimeout(() => window.location.assign(checkoutUrl(plan)), HANDOVER_MS);
  };

  const stay = () => {
    clearTimeout(timer.current);
    window.stop();
    takeHandover();
    setPay('check');
  };

  if (step === 'plans')
    return (
      <FlowFrame step={STEP_INDEX.plans} aside={<Summary plan={plan} />} timerHref={backHref}>
        <FlowTitle key="plans" focus={moved}>
          {t('plan.h1')}
        </FlowTitle>
        <FlowLead>{t('plan.lead', { days: TRIAL_DAYS })}</FlowLead>
        <PlanChoice plan={plan} onChoose={choose} />
        <div className={BTNS}>
          <Button type="button" size="lg" onClick={() => go('account')}>
            {t(`plan.go.${plan}`)}
          </Button>
          <Button asChild variant="ghost">
            <a href="/pro">{t('flow.prev')}</a>
          </Button>
        </div>
      </FlowFrame>
    );

  if (step === 'account')
    return (
      <FlowFrame step={STEP_INDEX.account} aside={<Summary plan={plan} />} timerHref={backHref}>
        <FlowTitle key="account" focus={moved}>
          {ts('h1')}
        </FlowTitle>
        <FlowLead>{ts('lead')}</FlowLead>
        <SignInButtons
          key={note ? 'back' : 'new'}
          status={status}
          callbackURL={`/pro/checkout?plan=${plan}#pay`}
          initialNote={note}
          onSigned={onSigned}
        />
        <div className={BTNS}>
          <Button type="button" variant="ghost" onClick={() => go('plans')}>
            {t('flow.prev')}
          </Button>
        </div>
      </FlowFrame>
    );

  return (
    <FlowFrame step={STEP_INDEX.pay} foot={t('pay.polar')} timerHref={backHref}>
      {pay === 'closed' ? (
        <PayClosed key="closed" plan={plan} via={via} timerHref={backHref} focus={moved} onPay={handOver} />
      ) : pay === 'waiting' ? (
        <>
          <FlowTitle key="waiting" focus>
            {t('pay.waiting.h1')}
          </FlowTitle>
          <FlowLead>{t('pay.waiting.lead')}</FlowLead>
          <div role="status" className="mt-6 flex items-center gap-4 border-y border-line py-5 leading-[1.4]">
            <Spinner />
            <span>{t('pay.waiting.now')}</span>
          </div>
          <div className={BTNS}>
            <Button asChild variant="secondary" size="md">
              <a href={checkoutUrl(plan)}>
                <ExternalLink aria-hidden="true" />
                {t('pay.waiting.open')}
              </a>
            </Button>
            <Button type="button" variant="ghost" onClick={stay}>
              {t('flow.cancel')}
            </Button>
          </div>
        </>
      ) : (
        <>
          <FlowTitle key="check" focus={moved}>
            {t('pay.h1')}
          </FlowTitle>
          <PayLead />
          {unavailable ? (
            <Say icon={TriangleAlert} tone="blocked" title={t('pay.unavailable.h')} className="mt-6">
              {t('pay.unavailable.d')}
            </Say>
          ) : null}
          <Bill plan={plan} via={via} />
          <div className={BTNS}>
            <Button type="button" size="lg" onClick={handOver}>
              <ExternalLink aria-hidden="true" />
              {t('pay.go')}
            </Button>
            <Button type="button" variant="ghost" onClick={() => go('plans')}>
              {t('flow.prev')}
            </Button>
          </div>
        </>
      )}
    </FlowFrame>
  );
}

function PayLead() {
  const t = useTranslations('proflow.daylight.pay');
  const day = useDueDay();
  return <FlowLead>{t('lead', { date: day })}</FlowLead>;
}
