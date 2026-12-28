'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { ExternalLink, Play, Plus, Square } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Sign } from '@/components/daylight/sign';
import { TEXT_LINK } from '@/components/pro/flow';
import { House } from '@/components/pro/house';
import { LapseNote } from '@/components/pro/lapse';
import { ScreenList, type IHere } from '@/components/pro/screen-list';
import { Button } from '@/components/ui/button';
import { planDate, portalUrl, priceLabel, TRIAL_DAYS } from '@/lib/pro/plans';
import { setReminderOff } from '@/lib/pro/reminder';
import type { IProLicense } from '@/lib/tool/pro';
import { isAwake, type TWakeState } from '@/lib/wake';
import { useGlance, useTickValue, type IGlance, type ITick } from '../context';
import { PanelBody, PanelFoot } from './shell';

const ADDS = ['setup', 'start', 'history', 'help'] as const;
const STOPS = ['sync', 'start', 'history'] as const;
const STAYS = ['look', 'data'] as const;

const go = (url: string) => () => window.location.assign(url);
// Polar opens beside the timer, so a running session is never left.
const openPolar = () => void window.open(portalUrl(), '_blank', 'noopener');
const focusOnMount = (el: HTMLElement | null) => {
  el?.focus();
};

// About Pro, from Settings: what it adds, what it costs and where to read the rest.
export function ProPanel() {
  const g = useGlance();
  const t = useTranslations('proflow.daylight.about');
  const price = priceLabel('yearly');
  // Someone who has read this needs no reminder about it.
  useEffect(() => setReminderOff(true), []);
  return (
    <>
      <PanelBody>
        <p className="m-0 type-body">{t('lead')}</p>
        <dl className="m-0 border-b border-line">
          {ADDS.map((key) => (
            <div key={key} className="border-t border-line py-3">
              <dt className="font-semibold">{t(`${key}.h`)}</dt>
              <dd className="m-0 mt-0.5 type-small text-ink-2">{t(`${key}.d`)}</dd>
            </div>
          ))}
        </dl>
        <p className="m-0 type-small">
          <b className="font-bold">{t('price', { price })}</b> {t('terms', { days: TRIAL_DAYS })}
        </p>
        <a href="/pro" className={`${TEXT_LINK} inline-flex min-h-11 items-center self-start type-small font-medium`}>
          {t('more')}
        </a>
      </PanelBody>
      <PanelFoot
        primary={{ label: t('try', { days: TRIAL_DAYS }), go: go('/pro/checkout?plan=yearly') }}
        secondary={{ label: t('later'), go: () => g.a.close() }}
      />
    </>
  );
}

export function ProDonePanel() {
  const g = useGlance();
  const t = useTranslations('proflow.daylight.welcome');
  return (
    <>
      <PanelBody>
        <div className="mx-auto w-full max-w-[260px]">
          <House lit="first" tall />
        </div>
        <h3 className="m-0 mt-2 type-heading">{t('h')}</h3>
        <p className="m-0">{t('d')}</p>
      </PanelBody>
      <PanelFoot
        primary={{ label: t('back'), go: () => g.a.close() }}
        secondary={{ label: t('screens'), go: () => g.a.open('devices') }}
      />
    </>
  );
}

function Row({ title, desc, children }: { title: string; desc: string; children: ReactNode }) {
  return (
    <div className="flex min-h-[60px] flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line py-2">
      <div className="min-w-0 flex-[1_1_150px] leading-[1.4]">
        <b className="block font-semibold">{title}</b>
        <span className="type-small text-ink-2">{desc}</span>
      </div>
      {children}
    </div>
  );
}

function PolarButton({ label }: { label: string }) {
  const t = useTranslations('proflow.daylight');
  return (
    <Button asChild variant="secondary">
      <a href={portalUrl()} target="_blank" rel="noopener">
        <ExternalLink aria-hidden="true" />
        {label}
        <span className="sr-only">{t('newTab')}</span>
      </a>
    </Button>
  );
}

function NoPro() {
  const g = useGlance();
  const t = useTranslations('proflow.daylight.none');
  return (
    <>
      <PanelBody>
        <div className="rounded-panel border-[1.5px] border-dashed border-edge p-5">
          <h3 className="m-0 type-subhead">{t('h')}</h3>
          <p className="m-0 mt-1.5">{t('d')}</p>
        </div>
      </PanelBody>
      <PanelFoot
        primary={{ label: t('about'), go: () => g.a.open('pro') }}
        secondary={{ label: t('key'), go: go('/pro/activate') }}
      />
    </>
  );
}

function Plan({ license, back, onCancel }: { license: IProLicense; back: boolean; onCancel: () => void }) {
  const g = useGlance();
  const t = useTranslations('proflow.daylight.plan');
  const { plan, periodEnd, lapse } = license;
  const end = planDate(lapse || periodEnd === null ? license.until : periodEnd, g.lang);
  const { devices, list, maxDevices } = g.pro;
  return (
    <PanelBody>
      {lapse ? (
        <LapseNote license={license} />
      ) : (
        <div className="mb-2">
          <h3 className="m-0 type-heading">{t('on')}</h3>
          <p className="m-0 mt-1.5">
            {plan === 'lifetime'
              ? t('lifetime')
              : `${t(`now.${plan}`, { price: priceLabel(plan) })} ${t('until', { date: end })}`}
          </p>
        </div>
      )}
      <div className="border-t border-line">
        {lapse ? null : (
          <Row title={t('card')} desc={t('byPolar')}>
            <PolarButton label={t('update')} />
          </Row>
        )}
        <Row
          title={t('screens')}
          desc={list === 'ready' ? t('used', { n: devices.length, max: maxDevices }) : t('upTo', { max: maxDevices })}
        >
          <Button type="button" variant="secondary" onClick={() => g.a.open('devices')}>
            {t('see')}
          </Button>
        </Row>
        <Row title={t('receipts')} desc={t('receiptsD')}>
          <PolarButton label={t('seeReceipts')} />
        </Row>
        {plan === 'lifetime' || lapse === 'lapsed' ? null : (
          <Row title={t('cancel')} desc={t('stays', { date: end })}>
            <Button ref={back ? focusOnMount : null} type="button" variant="secondary" onClick={onCancel}>
              {t('cancel')}
            </Button>
          </Row>
        )}
      </div>
    </PanelBody>
  );
}

function List({ title, items }: { title: string; items: readonly string[] }) {
  return (
    <>
      <h4 className="m-0 mt-3 type-body font-bold">{title}</h4>
      <ul className="m-0 list-disc ps-5 leading-[1.45] [&>li]:py-[3px]">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </>
  );
}

// Cancelling itself happens at Polar. This view says what it changes first, and never that it is done.
function Cancel({ license, onKeep }: { license: IProLicense; onKeep: () => void }) {
  const g = useGlance();
  const t = useTranslations('proflow.daylight.cancel');
  const end = license.lapse || license.periodEnd === null ? license.until : license.periodEnd;
  return (
    <>
      <PanelBody>
        <h3 ref={focusOnMount} tabIndex={-1} className="m-0 type-heading text-balance outline-none">
          {t('h', { date: planDate(end, g.lang) })}
        </h3>
        <p className="m-0">{t('d')}</p>
        <List title={t('stops')} items={STOPS.map((key) => t(`stop.${key}`))} />
        <List title={t('stays')} items={STAYS.map((key) => t(`stay.${key}`))} />
      </PanelBody>
      <PanelFoot
        primary={{ label: t('keep'), go: onKeep }}
        secondary={{ label: t('go'), icon: ExternalLink, danger: true, go: openPolar }}
      />
    </>
  );
}

export function PlanPanel() {
  const g = useGlance();
  const [view, setView] = useState<'plan' | 'cancel' | 'back'>('plan');
  const { license } = g.pro;
  if (!license) return <NoPro />;
  if (view === 'cancel') return <Cancel license={license} onKeep={() => setView('back')} />;
  return <Plan license={license} back={view === 'back'} onCancel={() => setView('cancel')} />;
}

// The exact status words of the timer.
function statusWords(g: IGlance, tick: ITick): string {
  const { t, st, indef } = g;
  const time = g.until(tick.endsAt);
  switch (st) {
    case 'idle':
    case 'starting':
    case 'needsyou':
    case 'unsupported':
      return t(`pill.${st}`);
    case 'running':
      return indef ? t('pill.awakeOpen') : t('pill.awake', { time });
    case 'fallback':
      return indef ? t('pill.fallbackOpen') : t('pill.fallback', { time });
    case 'paused':
      return indef ? t('pill.pausedOpen') : t('pill.paused', { dur: g.dur(tick.remain) });
    case 'blocked':
      return t('pill.blocked', { reason: t(`reason.${g.reason}`) });
    case 'ended':
      return t('pill.ended', { time: g.time(g.endedAt ?? tick.now) });
  }
}

const LIGHT: Record<TWakeState, { slat: number; glow: number } | null> = {
  idle: { slat: 0.2, glow: 0.6 },
  starting: { slat: 0.42, glow: 0.85 },
  running: { slat: 1, glow: 0.93 },
  fallback: { slat: 1, glow: 0.93 },
  paused: { slat: 0.5, glow: 0.8 },
  needsyou: { slat: 1, glow: 0.4 },
  blocked: null,
  unsupported: null,
  ended: { slat: 0.2, glow: 0.6 },
};

function HereAction() {
  const g = useGlance();
  const t = useTranslations('proflow.daylight.screens');
  // While the browser is asked or has said no, the timer beside the panel has the next step.
  if (g.st === 'starting' || g.st === 'blocked') return null;
  const [Icon, label, press] = isAwake(g.st)
    ? ([Square, t('stop'), g.a.stop] as const)
    : g.st === 'paused' || g.st === 'needsyou'
      ? ([Play, t('resume'), g.a.resume] as const)
      : ([Play, t('start'), g.a.start] as const);
  return (
    <Button type="button" variant="secondary" onClick={() => press()}>
      <Icon className="fill-current" aria-hidden="true" />
      {label}
    </Button>
  );
}

// Your screens: this one with its real state and its button. The others show when they last checked in, because the
// server cannot say whether they are awake.
export function DevicesPanel() {
  const g = useGlance();
  const t = useTranslations('proflow.daylight.screens');
  const [adding, setAdding] = useState(false);
  const words = useTickValue((tick) => statusWords(g, tick));
  // The small window moves in fiftieths, so the list is not drawn again every second.
  const p = useTickValue((tick) => Math.round((tick.passed / Math.max(1, tick.span)) * 50) / 50);
  const light = LIGHT[g.st];
  const { devices, list, maxDevices } = g.pro;
  if (list === 'none') return <NoPro />;
  const here: IHere = {
    status: (
      <span className="flex items-start gap-1.5 [--hole:var(--sheet)]">
        <Sign state={g.st} className="mt-0.5" />
        {words}
      </span>
    ),
    light: light ? { p, ...light } : null,
    action: <HereAction />,
  };
  const canAdd = list === 'ready' && devices.length > 1 && devices.length < maxDevices && !adding;
  return (
    <>
      <PanelBody>
        <div>
          <ScreenList here={here} adding={adding} />
        </div>
      </PanelBody>
      {canAdd ? <PanelFoot primary={{ label: t('add.go'), icon: Plus, go: () => setAdding(true) }} /> : null}
    </>
  );
}
