'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { useLocale } from 'next-intl';
import { blockReason } from '@/components/pip/words';
import { useLowBattery, useWakeStill } from '@/components/tool/hooks';
import { clockDial } from '@/lib/clock-format';
import { useFaceTheme } from '@/lib/surfaces/hooks';
import { EXTEND_SEC, surfaceView } from '@/lib/surfaces/session';
import {
  postWidgetData,
  presetSeconds,
  readWidgetAction,
  WIDGET_PRESETS,
  type IWidgetData,
  type TWidgetAction,
} from '@/lib/surfaces/widgets';
import { useToolSettings } from '@/lib/tool/settings';
import { isToolLang } from '@/lib/tool/strings';
import { useWake, wake } from '@/lib/wake';
import { useWidgetData, WidgetLarge, WidgetQuickStart, WidgetScreen, WidgetSmall } from './widget-tiles';

const REST = {
  state: 'idle',
  totalSec: 3600,
  endsAt: null,
  pausedAt: null,
  pauseReason: null,
  endedAt: null,
  mode: null,
} as const;

const QUICK = WIDGET_PRESETS[0];

function runWidgetAction(a: TWidgetAction): void {
  if (a.action === 'extend') wake.extend(EXTEND_SEC);
  else if (a.action === 'stop') wake.stop();
  else if (a.action === 'resume') wake.resume();
  else if (a.action === 'preset') {
    const sec = presetSeconds(a.preset);
    if (sec !== null) {
      wake.stop();
      wake.start(sec);
    }
  }
}

const watchWorker = (cb: () => void) => {
  const sw = typeof navigator === 'undefined' ? undefined : navigator.serviceWorker;
  sw?.addEventListener('controllerchange', cb);
  return () => sw?.removeEventListener('controllerchange', cb);
};

// Widgets are fed through the service worker, so a page no worker controls has nobody to tell.
function useWidgetHost(): boolean {
  return useSyncExternalStore(
    watchWorker,
    () => 'serviceWorker' in navigator && navigator.serviceWorker.controller !== null,
    () => false,
  );
}

// The widgets read to the minute, so the clock here turns once a minute, on the minute.
function useMinute(): number {
  const [minute, setMinute] = useState(() => Math.floor(Date.now() / 60_000));
  useEffect(() => {
    let id = 0;
    const tick = () => {
      setMinute(Math.floor(Date.now() / 60_000));
      id = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 5);
    };
    id = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 5);
    return () => window.clearTimeout(id);
  }, []);
  return minute;
}

function WidgetFeed() {
  const locale = useLocale();
  const { h12, clockSet } = useToolSettings();
  const snap = useWakeStill();
  const reason = blockReason(snap.advice, useLowBattery());
  const data = useWidgetData();
  const minute = useMinute();
  const lang = isToolLang(locale) ? locale : 'en';
  const fmt = clockDial(locale, clockSet ? !h12 : null);
  // A session younger than this minute counts from its own start, so it never reads as longer than it is.
  const now = Math.max(minute * 60_000, snap.startedAt ?? 0);
  const read = (s: Parameters<typeof surfaceView>[0]) =>
    JSON.stringify(data(surfaceView(s, { locale, fmt }), { now: s.now, lang, fmt, reason }));
  const json = read({ ...snap, now });
  const rest = read({ ...REST, now });

  // Another tab that keeps the screen awake feeds the widgets itself.
  const quiet = snap.peerHolds;
  useEffect(() => {
    if (!quiet) postWidgetData(JSON.parse(json) as IWidgetData);
  }, [json, quiet]);

  // A closed tab holds no lock, so the widgets must not go on saying the screen is awake.
  useEffect(() => {
    if (quiet) return;
    const onHide = () => postWidgetData(JSON.parse(rest) as IWidgetData);
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) postWidgetData(JSON.parse(json) as IWidgetData);
    };
    window.addEventListener('pagehide', onHide);
    window.addEventListener('pageshow', onShow);
    return () => {
      window.removeEventListener('pagehide', onHide);
      window.removeEventListener('pageshow', onShow);
    };
  }, [json, rest, quiet]);

  return null;
}

// Keeps the installed app's widgets in step with this tab and carries out their taps (through the service worker).
// The feed and its clock run only while a service worker is there to pass the data on.
export function WidgetSync() {
  const hosted = useWidgetHost();

  useEffect(() => {
    const sw = typeof navigator === 'undefined' ? undefined : navigator.serviceWorker;
    if (!sw) return;
    const onMessage = (ev: MessageEvent<unknown>) => {
      const a = readWidgetAction(ev.data);
      if (a) runWidgetAction(a);
    };
    sw.addEventListener('message', onMessage);
    return () => sw.removeEventListener('message', onMessage);
  }, []);

  return hosted ? <WidgetFeed /> : null;
}

// The three widgets, live from the engine, for the dev board.
export function LiveWidgets({ className }: { className?: string }) {
  const locale = useLocale();
  const { h12, clockSet, label } = useToolSettings();
  const snap = useWake();
  const theme = useFaceTheme();
  const view = surfaceView(snap, { locale, fmt: clockDial(locale, clockSet ? !h12 : null) });
  const tile = {
    view,
    theme,
    label,
    onExtend: () => runWidgetAction({ action: 'extend' }),
    onStop: () => runWidgetAction({ action: 'stop' }),
    onResume: () => runWidgetAction({ action: 'resume' }),
    onStart: () => QUICK && runWidgetAction({ action: 'preset', preset: QUICK.preset }),
  };
  return (
    <WidgetScreen className={className}>
      <WidgetLarge {...tile} />
      <WidgetSmall {...tile} />
      <WidgetQuickStart {...tile} />
    </WidgetScreen>
  );
}
