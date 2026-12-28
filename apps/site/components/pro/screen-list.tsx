'use client';

import { Copy, Info, TriangleAlert, WifiOff } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useRef, useState, type ReactNode } from 'react';
import { WindowLight } from '@/components/daylight/window-light';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { isLocale } from '@/i18n/locales';
import type { TDeviceKind } from '@/lib/pro/device';
import { planDate } from '@/lib/pro/plans';
import { pro, usePro, type IProDevice } from '@/lib/tool/pro';
import { cn } from '@/lib/utils';
import { Say } from './flow';

// What only this screen knows about itself: its session, its light and its button.
export interface IHere {
  status: ReactNode;
  light: { p: number; slat: number; glow: number } | null;
  action: ReactNode;
}

const PANE: Record<TDeviceKind, string> = {
  laptop: 'h-[42px] w-[66px] shadow-[0_4px_0_-1px_var(--edge)]',
  desktop: 'h-[42px] w-[72px]',
  tablet: 'h-11 w-[58px]',
  phone: 'h-12 w-[26px]',
};

const focusOnMount = (el: HTMLElement | null) => {
  el?.focus();
};

function Pane({ kind, light }: { kind: TDeviceKind; light: IHere['light'] }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative row-span-2 block self-center justify-self-center overflow-hidden rounded-[6px] border-[3px] border-ink bg-linear-100 from-wall to-wall-hi [--light-bar:3px] [--light-pane:19px] [--light-slat:6px] [--light-soft:1px] [--w:66px] dark:border-edge max-[359px]:hidden',
        PANE[kind],
      )}
    >
      {light ? <WindowLight {...light} /> : null}
    </span>
  );
}

function Remove({ device, onKeep, onGone }: { device: IProDevice; onKeep: () => void; onGone: () => void }) {
  const t = useTranslations('proflow.daylight.screens');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const remove = async () => {
    setBusy(true);
    setFailed(false);
    // The row stays until the server confirms.
    const gone = await pro.removeDevice(device.id);
    setBusy(false);
    if (gone) onGone();
    else setFailed(true);
  };
  return (
    <div
      role="group"
      aria-label={t('remove.ask', { name: device.name })}
      className="col-span-full pt-3 transition-opacity duration-quick ease-out starting:opacity-0"
    >
      <p className="m-0 type-small">
        <b className="font-bold">{t('remove.ask', { name: device.name })}</b>{' '}
        {t(device.current ? 'remove.here' : 'remove.other')}
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        <Button type="button" variant="destructive" loading={busy} onClick={() => void remove()}>
          {t('remove.go')}
        </Button>
        <Button ref={focusOnMount} type="button" variant="secondary" onClick={onKeep}>
          {t('remove.keep')}
        </Button>
      </div>
      {failed ? (
        <p role="alert" className="m-0 mt-3 flex items-start gap-2 type-small font-medium">
          <TriangleAlert className="mt-px size-5 flex-none text-blocked" strokeWidth={1.75} aria-hidden="true" />
          {t('remove.failed')}
        </p>
      ) : null}
    </div>
  );
}

function Row({ device, here, onGone }: { device: IProDevice; here: IHere | null; onGone: () => void }) {
  const t = useTranslations('proflow.daylight.screens');
  const locale = useLocale();
  const [asking, setAsking] = useState(false);
  const back = useRef<HTMLButtonElement>(null);
  const keep = () => {
    setAsking(false);
    requestAnimationFrame(() => back.current?.focus());
  };
  return (
    <li
      className="grid grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-x-3.5 border-t border-line py-3 max-[359px]:grid-cols-[0_minmax(0,1fr)_auto] max-[359px]:gap-x-0"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !asking) return;
        event.stopPropagation();
        event.preventDefault();
        keep();
      }}
    >
      <Pane kind={device.kind} light={device.current ? (here?.light ?? null) : null} />
      <div className="col-start-2 min-w-0 leading-[1.3]">
        <b className="me-1.5 font-semibold wrap-anywhere">{device.name}</b>
        {device.current ? <span className="type-small text-ink-2">{t('here')}</span> : null}
      </div>
      <div className="col-start-3 flex min-h-11 items-center justify-end">
        {device.current && !asking ? here?.action : null}
      </div>
      <div className="col-start-2 col-end-4 flex min-h-11 items-center justify-between gap-2">
        <div className="min-w-0 type-small">
          {device.current
            ? (here?.status ?? t('hereOn'))
            : t('seen', { date: planDate(device.lastSeen, isLocale(locale) ? locale : 'en') })}
        </div>
        {asking ? null : (
          <Button
            ref={back}
            type="button"
            variant="ghost"
            aria-label={t('remove.name', { name: device.name })}
            onClick={() => setAsking(true)}
            className="-me-3 flex-none"
          >
            {t('remove.word')}
          </Button>
        )}
      </div>
      {asking ? <Remove device={device} onKeep={keep} onGone={onGone} /> : null}
    </li>
  );
}

function AddScreen({ alone = false }: { alone?: boolean }) {
  const t = useTranslations('proflow.daylight.screens');
  const [copied, setCopied] = useState(false);
  const copy = () => {
    void navigator.clipboard.writeText(`${window.location.origin}/pro/activate`).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      },
      () => undefined,
    );
  };
  return (
    <div className="mb-6 rounded-panel border-[1.5px] border-dashed border-edge p-5">
      <h3 className="m-0 type-subhead">{t(alone ? 'add.alone' : 'add.h')}</h3>
      <p className="m-0 mt-1.5 mb-4 leading-[1.5]">{t('add.d')}</p>
      <Button type="button" variant="secondary" onClick={copy}>
        <Copy aria-hidden="true" />
        <span className="grid" aria-live="polite">
          <span
            aria-hidden={copied}
            className={cn('col-start-1 row-start-1 transition-opacity duration-quick', copied && 'opacity-0')}
          >
            {t('add.copy')}
          </span>
          <span
            aria-hidden={!copied}
            className={cn('col-start-1 row-start-1 transition-opacity duration-quick', !copied && 'opacity-0')}
          >
            {t('add.copied')}
          </span>
        </span>
      </Button>
    </div>
  );
}

// The screens that share this Pro. The server knows when each last checked in and nothing about its timer, so only
// this screen shows a state and a button.
export function ScreenList({ here, adding = false }: { here: IHere | null; adding?: boolean }) {
  const t = useTranslations('proflow.daylight.screens');
  const { devices, list, maxDevices } = usePro();
  const count = useRef<HTMLParagraphElement>(null);

  if (list === 'none') return null;

  if (list === 'loading' && devices.length === 0)
    return (
      <div role="status">
        <span className="sr-only">{t('loading')}</span>
        <div className="fill-mode-both delay-300 duration-quick animate-in fade-in-0">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3.5 border-t border-line py-3">
              <Skeleton className="h-11 w-[72px]" />
              <Skeleton className="h-11 flex-1" />
            </div>
          ))}
        </div>
      </div>
    );

  return (
    <>
      {list === 'offline' ? (
        <div className="mb-4 flex flex-col items-start gap-3">
          <Say icon={WifiOff} tone="info" title={t('offline.h')} className="w-full">
            {t('offline.d')}
          </Say>
          <Button type="button" variant="secondary" onClick={() => pro.reloadDevices()}>
            {t('offline.again')}
          </Button>
        </div>
      ) : null}
      {devices.length >= maxDevices ? (
        <Say icon={Info} tone="info" title={t('full.h', { max: maxDevices })} className="mb-4">
          {t('full.d')}
        </Say>
      ) : list === 'ready' && (adding || devices.length === 1) ? (
        <AddScreen alone={devices.length === 1} />
      ) : null}
      {devices.length > 0 ? (
        <>
          <p ref={count} tabIndex={-1} aria-live="polite" className="m-0 pb-2 type-small text-ink-2 outline-none">
            {t('count', { n: devices.length, max: maxDevices })}
          </p>
          <ul className="m-0 list-none p-0">
            {devices.map((device) => (
              <Row key={device.id} device={device} here={here} onGone={() => count.current?.focus()} />
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}
