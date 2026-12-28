'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { createWakeLock, type TAdviceCode } from '@awaketab/wake';
import { EmbedWidget, type TEmbedReason } from '@/components/embed/embed-widget';
import { KitchenTimers } from '@/components/embed/kitchen-timers';
import { formatFullDate, formatFullDateTime, formatTime } from '@/lib/format';
import { createBridge, type IBridge } from '@/lib/embed/bridge';
import { formatClock, shortLeft } from '@/lib/embed/clock';
import { fetchEmbedConfig, onAccent, type IEmbedConfig } from '@/lib/embed/config';
import {
  EmbedEngine,
  elapsedMs,
  isRunning,
  planEnd,
  presetMs,
  remainingMs,
  type IEmbedSnapshot,
} from '@/lib/embed/engine';
import { embedAdvice, inIframe, wakeLockPolicy } from '@/lib/embed/policy';
import {
  EMBED_VERSION,
  parseEmbedQuery,
  reservedHeight,
  type IEmbedParams,
  type TEmbedTheme,
} from '@/lib/embed/protocol';
import {
  addTimer,
  readTimers,
  renameTimer,
  safeStorage,
  settleTimers,
  writeTimers,
  type ICookTimer,
} from '@/lib/embed/timers';
import { ROUTES, SITE } from '@/lib/routes';
import { useWindowNow } from '@/lib/surfaces/hooks';
import { playChime } from '@/lib/tool/sound';
import { cn } from '@/lib/utils';
import type { TWakeState } from '@/lib/wake';

type TWhy = 'site' | 'secure' | 'browser' | 'old' | 'unsupported';

const FIX: Record<TWhy, string> = {
  site: `${SITE}${ROUTES.embed}#allow`,
  secure: `${SITE}${ROUTES.help}`,
  browser: `${SITE}${ROUTES.help}`,
  old: `${SITE}${ROUTES.support}`,
  unsupported: `${SITE}${ROUTES.support}`,
};
const REASON: Partial<Record<TWhy, TEmbedReason>> = { site: 'policy', secure: 'insecure' };

function whyOf(advice: TAdviceCode | null, unsupported: boolean): TWhy {
  if (advice === 'iframe_no_allow' || advice === 'permissions_policy') return 'site';
  if (advice === 'insecure_context') return 'secure';
  if (advice === 'ios_safari_old' || advice === 'firefox_old') return 'old';
  return unsupported ? 'unsupported' : 'browser';
}

// What the reader is told. A site that has not allowed the lock is blocked before the first try, unless the video
// fallback got through.
function stateOf(snap: IEmbedSnapshot, siteBlocks: boolean): TWakeState {
  if (isRunning(snap.lock)) {
    if (snap.session?.pausedAt != null) return 'paused';
    return snap.lock === 'fallback' ? 'fallback' : 'running';
  }
  if (snap.lock === 'requesting') return 'starting';
  if (siteBlocks || snap.lock === 'denied') return 'blocked';
  if (snap.lock === 'lost') return 'needsyou';
  if (snap.lock === 'unsupported') return snap.tapNeeded ? 'idle' : 'unsupported';
  return 'idle';
}

function useScheme(): 'light' | 'dark' {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    },
    () => (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
    () => 'light',
  );
}

// The iframe app at /embed/cook: the widget, its own wake engine, the postMessage bridge to the host page and the
// licence lookup by the verified parent hostname.
export function EmbedApp() {
  const t = useTranslations('embed');
  const td = useTranslations('embed.daylight');
  const tu = useTranslations('surfaces.unit');
  const locale = useLocale();
  const [params, setParams] = useState<IEmbedParams | null>(null);
  const [theme, setTheme] = useState<TEmbedTheme>('auto');
  const [cfg, setCfg] = useState<IEmbedConfig | null>(null);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [timers, setTimers] = useState<ICookTimer[]>([]);
  const [width, setWidth] = useState(0);
  const engine = useMemo(() => new EmbedEngine(() => createWakeLock()), []);
  const snap = useSyncExternalStore(engine.subscribe, engine.getSnapshot, engine.getSnapshot);
  const scheme = useScheme();
  const now = useWindowNow(null);
  const root = useRef<HTMLDivElement | null>(null);
  const bridge = useRef<IBridge | null>(null);

  useEffect(() => {
    const p = parseEmbedQuery(window.location.search);
    setParams(p);
    setTheme(p.theme);
    setAllowed(wakeLockPolicy(document));
    const store = safeStorage(window);
    if (p.mode === 'cook' && p.size === 'full') setTimers(readTimers(store));
    const b = createBridge(window, p.host, (cmd) => {
      if (cmd.type === 'awaketab:stop') engine.stop();
      else if (cmd.type === 'awaketab:theme') setTheme(cmd.theme);
      else void engine.start(planEnd(p, Date.now(), cmd), true);
    });
    bridge.current = b;
    void fetchEmbedConfig(b.host).then((c) => {
      setCfg(c);
      if (p.theme === 'auto' && c.scheme && c.scheme !== 'auto') setTheme(c.scheme);
    });
    b.post({ type: 'awaketab:ready', version: EMBED_VERSION });
    return () => {
      b.dispose();
      engine.destroy();
    };
  }, [engine]);

  useEffect(() => {
    if (!params) return;
    const s = snap.session;
    bridge.current?.post({
      type: 'awaketab:state',
      lock: snap.lock,
      status: s ? (s.pausedAt !== null ? 'paused' : 'active') : 'inactive',
      endsAt: s?.endsAt ?? null,
      mode: params.mode,
    });
  }, [snap.lock, snap.session, params]);

  useEffect(() => {
    const el = root.current;
    if (!el || typeof ResizeObserver === 'undefined' || !params) return;
    let last = 0;
    const ro = new ResizeObserver(() => {
      setWidth(el.clientWidth);
      const h = Math.ceil(el.getBoundingClientRect().height);
      if (h > 0 && h !== last) {
        last = h;
        bridge.current?.post({ type: 'awaketab:resize', height: h });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [params]);

  useEffect(() => {
    const { list, done } = settleTimers(timers, now);
    if (done.length === 0) return;
    setTimers(list);
    writeTimers(safeStorage(window), list);
    playChime('bell');
  }, [now, timers]);

  useEffect(() => engine.onEnded(() => playChime('two')), [engine]);

  const shown = theme === 'auto' ? scheme : theme;
  if (!params) return <div className={cn(shown, 'min-h-dvh bg-sheet')} />;

  const s = snap.session;
  const state = stateOf(snap, inIframe(window) && allowed === false);
  const failed = state === 'blocked' || state === 'unsupported';
  const advice = embedAdvice(snap.advice, allowed);
  const why = whyOf(allowed === false ? 'iframe_no_allow' : advice, state === 'unsupported');
  const clock = params.mode === 'clock';
  const cook = params.mode === 'cook' && params.size === 'full';
  const ms = s ? (remainingMs(s, now) ?? elapsedMs(s, now)) : presetMs(params, now);

  const untilOf = (end: number): string => {
    const day = new Date(now);
    if (new Date(end).toDateString() === day.toDateString()) return formatTime(end, locale);
    day.setDate(day.getDate() + 1);
    return new Date(end).toDateString() === day.toDateString()
      ? td('tomorrow', { time: formatTime(end, locale) })
      : formatFullDateTime(end, locale);
  };
  const lineOf = (): string => {
    if (failed) return td(`why.${why}`);
    if (snap.tapNeeded) return t('advice.tapToStart');
    if (state === 'paused') return td('pausedLine');
    if (clock) return formatFullDate(now, locale);
    if (params.mode === 'minimal') return t(isRunning(snap.lock) ? 'minimal.live' : 'minimal.idle');
    return t('foot');
  };

  const start = () => void engine.start(planEnd(params, Date.now()));
  const onMain = () => {
    if (failed || state === 'needsyou') {
      if (s) void engine.retry();
      else start();
    } else if (state === 'idle') start();
    else engine.stop();
  };
  const save = (list: ICookTimer[]) => {
    setTimers(list);
    writeTimers(safeStorage(window), list);
  };
  const onAdd = (minutes: number) => {
    const next = addTimer(timers, minutes, '', Date.now(), crypto.randomUUID().slice(0, 8));
    save(next);
    if (!s) start();
    const end = next.at(-1)?.endsAt;
    if (end !== undefined) engine.holdUntil(end);
  };

  return (
    <div className={cn(shown, 'min-h-dvh bg-sheet')}>
      <div ref={root} className="flex w-full" style={{ minHeight: reservedHeight(params, width) }}>
        <EmbedWidget
          mode={params.mode}
          size={params.size}
          theme={shown}
          state={state}
          until={s?.endsAt ? untilOf(s.endsAt) : null}
          left={s?.endsAt ? shortLeft(ms, tu('min'), tu('h')) : null}
          reason={REASON[why] ?? 'unknown'}
          digits={clock ? formatTime(now, locale) : formatClock(ms)}
          line={lineOf()}
          fix={failed ? FIX[why] : null}
          accent={cfg?.accent ? { bg: cfg.accent, fg: onAccent(cfg.accent) } : null}
          timers={
            cook && (!failed || timers.length > 0) ? (
              <KitchenTimers
                timers={timers}
                now={now}
                format={formatClock}
                onAdd={onAdd}
                onRename={(id, name) => save(renameTimer(timers, id, name))}
                onRemove={(id) => save(timers.filter((x) => x.id !== id))}
              />
            ) : null
          }
          onMain={onMain}
          onPause={() => engine.togglePause()}
        />
      </div>
    </div>
  );
}
