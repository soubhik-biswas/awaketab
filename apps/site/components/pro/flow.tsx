'use client';

import { Check, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSyncExternalStore, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { House } from './house';

export const BTNS = 'mt-7 flex flex-wrap items-center gap-3 max-[599px]:[&>*]:w-full';
export const TEXT_LINK = 'text-ink underline decoration-[1.5px] underline-offset-4 hover:decoration-[3px]';

const STEPS = ['plan', 'signin', 'pay', 'on'] as const;
const LAYOUT = {
  single: 'min-[900px]:grid-cols-[minmax(0,620px)]',
  summary:
    'min-[600px]:max-w-[600px] min-[900px]:max-w-none min-[900px]:grid-cols-[minmax(0,620px)_minmax(0,360px)] min-[900px]:items-start min-[900px]:justify-between min-[900px]:gap-[72px]',
  house:
    'min-[600px]:grid-cols-[minmax(0,1fr)_280px] min-[900px]:grid-cols-[minmax(0,620px)_380px] min-[900px]:items-center min-[900px]:justify-between min-[900px]:gap-[72px]',
} as const;

let opened = 0;
const noChange = () => () => undefined;

// The moment the page opened, for the dates it promises. Null on the server, whose clock is not the reader's.
export function useOpenedAt(): number | null {
  return useSyncExternalStore<number | null>(
    noChange,
    () => (opened ||= Date.now()),
    () => null,
  );
}

const focusOnMount = (el: HTMLElement | null) => {
  el?.focus();
};

export function FlowTitle({ children, focus = false }: { children: ReactNode; focus?: boolean }) {
  return (
    <h1 ref={focus ? focusOnMount : null} tabIndex={-1} className="m-0 type-title text-balance outline-none">
      {children}
    </h1>
  );
}

export function FlowLead({ children }: { children: ReactNode }) {
  return <p className="m-0 mt-3 max-w-[56ch] type-body">{children}</p>;
}

function Steps({ step }: { step: number }) {
  const t = useTranslations('proflow.daylight.steps');
  return (
    <ol
      aria-label={t('label')}
      className="m-0 mb-8 flex list-none gap-2 p-0 min-[600px]:mb-12 min-[600px]:max-w-[720px]"
    >
      {STEPS.map((key, i) => {
        const done = i < step;
        const now = i === step;
        return (
          <li
            key={key}
            aria-current={now ? 'step' : undefined}
            className={cn(
              'flex flex-1 basis-0 flex-col gap-2 border-t-2 border-line pt-3 type-caption text-ink-2 min-[600px]:flex-row min-[600px]:text-[15px]',
              done && 'border-ink',
              now && 'border-t-4 border-ink pt-2.5 font-bold text-ink',
            )}
          >
            <span className="flex h-[18px] items-center font-bold min-[600px]:h-auto">
              {done ? <Check className="size-4" strokeWidth={2.5} aria-hidden="true" /> : i + 1}
            </span>
            {t(key)}
            {done ? <span className="sr-only">{t('done')}</span> : null}
          </li>
        );
      })}
    </ol>
  );
}

// The page of every Pro and sign-in step: the steps when there are any, the main column and one thing beside it.
export function FlowFrame({
  step,
  aside,
  house,
  foot,
  timerHref,
  children,
}: {
  step?: number | undefined;
  aside?: ReactNode;
  house?: 'none' | 'first' | undefined;
  foot?: string | undefined;
  timerHref: string;
  children: ReactNode;
}) {
  const t = useTranslations('proflow.daylight.flow');
  return (
    <div className="-mt-(--site-head) flex flex-col bg-sheet pt-(--site-head) text-ink [--hole:var(--sheet)]">
      <div className={cn('site-wrap', 'pt-6 pb-12 min-[900px]:pt-10 min-[900px]:pb-[72px]')}>
        {step === undefined ? null : <Steps step={step} />}
        <div className={cn('grid gap-10', LAYOUT[house ? 'house' : aside ? 'summary' : 'single'])}>
          <div className="min-w-0">{children}</div>
          {house ? (
            <div className="mx-auto w-full max-w-[300px] min-[600px]:max-w-[380px]">
              <House lit={house} tall />
            </div>
          ) : (
            aside
          )}
        </div>
      </div>
      <div className="border-t border-line">
        <div className={cn('site-wrap', 'flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3')}>
          <p className="m-0 type-small text-ink-2">{foot ?? t('free')}</p>
          <a href={timerHref} className={cn(TEXT_LINK, 'inline-flex min-h-11 items-center type-small font-medium')}>
            {t('back')}
          </a>
        </div>
      </div>
    </div>
  );
}

export interface IFact {
  name: string;
  value: ReactNode;
  note?: string;
}

export function Facts({ items, className }: { items: readonly IFact[]; className?: string }) {
  return (
    <dl className={cn('m-0', className)}>
      {items.map(({ name, value, note }) => (
        <div key={name} className="flex justify-between gap-4 border-b border-line py-3 leading-[1.4]">
          <dt className="text-ink-2">{name}</dt>
          <dd className="m-0 text-end font-semibold">
            {value}
            {note ? <span className="block type-small text-ink-2">{note}</span> : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}

const SIGNAL = { info: 'text-info', blocked: 'text-blocked', paused: 'text-paused' } as const;

// One fact and what to do about it, in the flow of the page.
export function Say({
  icon: Icon,
  tone,
  title,
  children,
  className,
}: {
  icon: LucideIcon;
  tone: keyof typeof SIGNAL;
  title: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === 'blocked' ? 'alert' : 'status'}
      className={cn(
        'flex gap-3 rounded-panel bg-wall-hi px-5 py-4 text-start leading-[1.4] text-ink dark:bg-well dark:inset-ring-[1.5px] dark:inset-ring-line',
        className,
      )}
    >
      <Icon className={cn('size-6 flex-none', SIGNAL[tone])} strokeWidth={1.75} aria-hidden="true" />
      <div className="min-w-0">
        <b className="font-bold">{title}</b>
        {children ? <p className="m-0 mt-1 type-small">{children}</p> : null}
      </div>
    </div>
  );
}

// A price that is not set shows as a dash and is said in words.
export function NoPrice() {
  const t = useTranslations('proflow.daylight.plan');
  return (
    <>
      <span aria-hidden="true">–</span>
      <span className="sr-only">{t('noPrice')}</span>
    </>
  );
}
