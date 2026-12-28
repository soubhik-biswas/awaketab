'use client';

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import dynamic from 'next/dynamic';
import { LazyMotion, MotionConfig } from 'motion/react';
import { useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import { useMediaQuery } from 'usehooks-ts';
import { ToolSurfaces } from '@/components/pip/tool-surfaces';
import { isLocale, localePath } from '@/i18n/locales';
import { cn } from '@/lib/utils';
import { localeDial } from '@/lib/clock-format';
import { formatDuration } from '@/lib/format';
import { clockTime, clockUntil, isLate, secondsOfDay } from '@/lib/tool/clock';
import { glanceFace } from '@/lib/tool/collections';
import { addHistory, useHistory } from '@/lib/tool/history';
import { countSession, firstDone, markSeen, useJourney } from '@/lib/tool/journey';
import { iconForLabel, savePreset, usePresets } from '@/lib/tool/presets';
import { usePro } from '@/lib/tool/pro';
import { readToolQuery, stripToolQuery } from '@/lib/tool/share';
import { playChime, setAmbient } from '@/lib/tool/sound';
import { STAGE_ID } from '@/lib/tool/stage-id';
import { UPDATE_EVENT, watchForUpdate } from '@/lib/tool/update';
import {
  closeVideoTip,
  updateSettings,
  useToolSettings,
  videoTipSeen,
  type IToolSettings,
  type TThemeChoice,
} from '@/lib/tool/settings';
import type { TToolLang } from '@/lib/tool/strings';
import { toolUi, useToolUi, type TBlockReason, type TPanel } from '@/lib/tool/ui';
import { isAwake, isLive, remainSec, wake } from '@/lib/wake';
import { useOnline } from '@/hooks/use-online';
import { Backdrop } from './backdrop';
import { ToolBoundary } from './boundary';
import {
  secondsUntil,
  ToolContext,
  useGlance,
  useTickValue,
  type IGlance,
  type IToolActions,
  type TBannerKind,
  type TT,
} from './context';
import { CALM_STEP_SEC, deviceFor, LOW_H, LOW_W, roomFor, STEP_SEC } from './fit';
import {
  useAway,
  useFrame,
  useFullscreen,
  useIdle,
  useLowBattery,
  useShift,
  useWakeStill,
  useWakeValue,
  type TWakeStill,
} from './hooks';
import { useKeys } from './keys';
import {
  clearShort,
  ControlsCatcher,
  ShortMessage,
  showExtended,
  showNote,
  showStopped,
  undoLast,
  useShortMessage,
} from './overlays';
import { LazyPalette, LazyPanels } from './panels/lazy';
import { START_QUEUED, ToolShell } from './shell';
import { Stage } from './stage';
import { TabBar, TopBar } from './top-bar';
import './glance.css';

const features = () => import('./motion-features').then((mod) => mod.default);

const LOW_SEC = 300;

const QaBridge = dynamic(() => import('./qa-bridge').then((m) => m.QaBridge), { ssr: false });

export interface IToolProps {
  lang?: TToolLang;
  initialView?: TPanel;
  readQuery?: boolean;
  qa?: boolean;
  className?: string;
}

function reasonFor(snap: TWakeStill, low: boolean): TBlockReason {
  if (snap.advice === 'insecure_context') return 'insecure';
  if (snap.advice === 'permissions_policy' || snap.advice === 'iframe_no_allow') return 'policy';
  return low ? 'battery' : 'unknown';
}

// The tab title is live: "59:12 left · AwakeTab".
function TabTitle() {
  const g = useGlance();
  const { t, st, indef } = g;
  const awake = isAwake(st);
  const secs = g.settings.secs;
  const left = useTickValue((tick) =>
    awake && !indef ? (secs ? formatDuration(tick.remain) : g.dur(tick.remain)) : '',
  );
  const baseTitle = useRef<string | null>(null);
  useEffect(() => {
    baseTitle.current ??= document.title;
    const base = 'AwakeTab';
    let title = baseTitle.current;
    if (awake && !indef) title = `${t('tab.left', { t: left })} · ${base}`;
    else if (awake) title = `${t('tab.awake')} · ${base}`;
    else if (st === 'paused') title = `${t('tab.paused')} · ${base}`;
    else if (st === 'blocked' || st === 'needsyou') title = `${t('tab.blocked')} · ${base}`;
    else if (st === 'ended') title = `${t('tab.up')} · ${base}`;
    document.title = title;
  }, [awake, indef, left, st, t]);
  return null;
}

const Surfaces = memo(ToolSurfaces);

// The tool: the home page's first screen. It measures its own frame and lays out to the device tier it finds. Until
// it has measured (on the server and in the first paint) it shows Set mode at rest as plain markup, so the headline
// and the start button are in the HTML and the window is never read during render.
export function Tool({ lang = 'en', initialView, readQuery = true, qa = false, className }: IToolProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const attach = useCallback((el: HTMLDivElement | null) => {
    ref.current = el;
    setRoot(el);
  }, []);
  const size = useFrame(ref);
  const state = useWakeValue((snap) => snap.state);
  useAway(ref);
  return (
    <div
      ref={attach}
      lang={lang}
      data-slot="tool"
      data-state={state}
      className={cn('tm relative isolate h-dvh w-full overflow-hidden font-sans type-body text-ink', className)}
    >
      <ToolBoundary>
        <LazyMotion features={features}>
          <MotionConfig reducedMotion="user">
            {size ? (
              <ToolApp lang={lang} frame={size} root={root} initialView={initialView} readQuery={readQuery} qa={qa} />
            ) : (
              <ToolShell lang={lang} />
            )}
          </MotionConfig>
        </LazyMotion>
      </ToolBoundary>
    </div>
  );
}

interface IAppProps {
  lang: TToolLang;
  frame: { w: number; h: number };
  root: HTMLDivElement | null;
  initialView?: TPanel;
  readQuery: boolean;
  qa: boolean;
}

function ToolApp({ lang, frame, root, initialView, readQuery, qa }: IAppProps) {
  const t: TT = useTranslations('tool.glance');
  const tf: TT = useTranslations('face');
  const tw: TT = useTranslations('tool.when');
  const tt: TT = useTranslations('tool.daylight.timer');
  const snap = useWakeStill();
  const settings = useToolSettings();
  const ui = useToolUi();
  const pro = usePro();
  const presets = usePresets();
  const history = useHistory();
  const journey = useJourney();
  const online = useOnline();
  const low = useLowBattery();
  const fs = useFullscreen();
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const { theme, resolvedTheme, setTheme } = useTheme();

  useEffect(() => {
    // Loaded after the first paint so the sign-in client never weighs on the tool's start.
    void import('@/lib/pro/client').then((m) => m.connectPro());
    markSeen();
    // The shell's script does this on a full page load, but does not run when the page is reached by a link.
    if (!/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent))
      document.documentElement.dataset.keys = 'pc';
  }, []);

  const W = frame.w;
  const H = frame.h;
  const device = deviceFor(W);
  const phone = device === 'phone';
  const faceTheme = resolvedTheme === 'light' ? 'light' : resolvedTheme === 'oled' ? 'oled' : 'dark';
  const themeChoice: TThemeChoice = theme === 'light' || theme === 'dark' || theme === 'oled' ? theme : 'auto';
  // Until a dial is picked the clock follows the language: 24-hour in German, Spanish, French and Portuguese.
  const fmt = settings.clockSet ? (settings.h12 ? 12 : 24) : localeDial(lang);
  const offset = ui.qa.offsetMs ?? 0;
  const st = snap.state;
  const live = isLive(st);
  const isSet = st === 'idle' || st === 'starting';
  const untilAt = ui.untilAt;
  const chosen = useWakeValue((s) =>
    untilAt === null ? settings.totalSec : secondsUntil(untilAt, s.now || Date.now()),
  );
  const indef = live ? snap.endsAt === null : chosen === 0;
  const total = live || st === 'ended' ? snap.totalSec : chosen;
  const panel = ui.panel;
  const [videoSeen, setVideoSeen] = useState(videoTipSeen);
  const qaBanner = ui.qa.banner && ui.qa.banner !== 'none' ? ui.qa.banner : null;
  // One at a time, the most useful first. Each problem that stops the session has its own words instead.
  const messages: ReadonlyArray<[TBannerKind, boolean]> = [
    ['conflict', snap.peerHolds && !live],
    ['update', ui.update],
    ['offline', !online],
    ['fallback', st === 'fallback' && !videoSeen],
    ['first', st === 'ended' && ui.first],
  ];
  const stuck = st === 'blocked' || st === 'unsupported' || st === 'needsyou';
  const banner: TBannerKind | null = stuck
    ? null
    : (qaBanner ?? messages.find(([kind, on]) => on && !ui.closed.includes(kind))?.[0] ?? null);
  const short = useShortMessage();
  const idleOn =
    (st === 'running' || st === 'fallback') && panel === 'none' && !settings.keepControls && !banner && !short;
  const idle = useIdle(idleOn, { root, steady: calm });
  const hidden = ui.qa.controls === 'hidden' || idle.idle;
  const shift = useShift(hidden && (fs.on || resolvedTheme === 'oled'));
  const still = low || settings.motion === 'still';
  const late = useWakeValue((s) => isLate(secondsOfDay((s.now || Date.now()) + offset)));
  const dim = settings.dim && late;
  const reason = ui.qa.reason ?? reasonFor(snap, low);

  const time = useCallback((ms: number) => clockTime(ms, lang, fmt), [lang, fmt]);
  // An end time, with "tomorrow" once it is past midnight.
  const until = useCallback(
    (ms: number) => clockUntil(ms, Date.now() + offset, lang, fmt, (at) => tw('tomorrow', { time: at })),
    [lang, fmt, offset, tw],
  );
  const dur = useCallback(
    (sec: number) => {
      const h = Math.floor(sec / 3600);
      const m = Math.round((sec % 3600) / 60);
      if (!h) return `${Math.max(m, sec > 0 ? 1 : 0)} ${t('unit.min')}`;
      return m ? `${h} ${t('unit.h')} ${m} ${t('unit.min')}` : `${h} ${t('unit.h')}`;
    },
    [t],
  );
  // The same length in whole words ("15 minutes", "1 hour"), for sentences and spoken labels.
  const durLong = useCallback(
    (sec: number) => {
      const h = Math.floor(sec / 3600);
      const m = Math.round((sec % 3600) / 60);
      if (!h) return t('long.min', { n: Math.max(m, sec > 0 ? 1 : 0) });
      return m ? `${t('long.hour', { n: h })} ${t('long.min', { n: m })}` : t('long.hour', { n: h });
    },
    [t],
  );
  const faceName = useCallback((face: unknown) => tf(`name.${glanceFace(face)}`), [tf]);

  const latest = useRef({ settings, until, dur, durLong, faceName, t, tt, presets });
  useEffect(() => {
    latest.current = { settings, until, dur, durLong, faceName, t, tt, presets };
  });

  const [announce, setAnnounce] = useState('');

  const a: IToolActions = useMemo(() => {
    const setLength = (sec: number, end: number | null = null) => {
      if (isLive(wake.getSnapshot().state)) {
        if (end === null) wake.setLength(sec);
        else wake.until(end);
        return;
      }
      toolUi.set({ untilAt: end });
      // A typed end time is for this session only; the length chosen before it stays the usual one.
      if (end !== null) return;
      wake.setLength(sec);
      updateSettings({ totalSec: sec });
    };
    const begin = () => {
      const end = toolUi.get().untilAt;
      if (end !== null && end > Date.now()) wake.until(end);
      else wake.start(latest.current.settings.totalSec);
    };
    return {
      start: () => {
        const s = wake.getSnapshot().state;
        if (s === 'ended' || s === 'idle' || s === 'unsupported') begin();
      },
      toggle: () => {
        const s = wake.getSnapshot().state;
        if (s === 'idle' || s === 'ended') begin();
        else wake.toggle();
      },
      pause: () => wake.pause(),
      resume: () => wake.resume(),
      stop: () => {
        const s = wake.getSnapshot();
        if (!isLive(s.state)) {
          wake.stop();
          return;
        }
        // An older Undo is over before this one starts.
        clearShort();
        const until = s.pausedAt ?? Date.now();
        const sec = s.startedAt === null ? 0 : Math.max(0, (until - s.startedAt - s.pausedMs) / 1000);
        const l = latest.current;
        wake.stopWithUndo();
        showStopped(
          sec < 60 ? l.tt('stoppedShort') : l.tt('stopped', { dur: l.dur(sec) }),
          l.t('toast.undo'),
          () => wake.undoStop(),
          () => wake.settleStop(),
        );
      },
      extend: (sec) => wake.extend(sec),
      shorten: (sec) => {
        const s = wake.getSnapshot();
        if (s.endsAt === null || !isLive(s.state)) return;
        const left = remainSec(s);
        if (left <= LOW_SEC) {
          showNote(latest.current.tt('low'));
          return;
        }
        // At least a minute is left, so a key never ends the session.
        wake.until(s.endsAt - Math.min(sec, left - 60) * 1000, false);
      },
      undo: () => {
        if (!undoLast()) wake.undoExtend();
      },
      setLength,
      useFallback: () => {
        wake.useFallback();
        if (toolUi.get().panel === 'help') toolUi.close();
      },
      checkAgain: () => wake.checkAgain(),
      takeOver: () => {
        const end = toolUi.get().untilAt;
        wake.takeOver();
        if (end !== null && end > Date.now()) wake.until(end);
      },
      reload: () => window.location.reload(),
      open: (p) => toolUi.open(p),
      close: () => toolUi.close(),
      setFace: (face) => {
        updateSettings({ face });
        setAnnounce(latest.current.t('an.face', { face: latest.current.faceName(face) }));
      },
      setTheme: (choice) => {
        setTheme(choice === 'auto' ? 'system' : choice);
        updateSettings({ theme: choice });
      },
      setVibe: (vibe) => updateSettings({ vibe }),
      setMotion: (motion) => updateSettings({ motion }),
      applyPreset: (p) => {
        updateSettings({ face: p.face, ...(p.vibe ? { vibe: p.vibe } : {}) });
        setLength(p.totalSec);
        toolUi.close();
        const s = wake.getSnapshot().state;
        if (!isAwake(s)) {
          if (isLive(s)) wake.stop();
          wake.start(p.totalSec);
        }
      },
      savePreset: () => {
        const cur = latest.current;
        const now = wake.getSnapshot();
        const end = toolUi.get().untilAt;
        const p = savePreset({
          label: cur.settings.label,
          totalSec: isLive(now.state)
            ? now.totalSec
            : end === null
              ? cur.settings.totalSec
              : secondsUntil(end, Date.now()),
          face: cur.settings.face,
          chime: cur.settings.chime !== 'off',
          vibe: cur.settings.vibe,
        });
        showNote(cur.t('recents.saved', { name: p.label }));
      },
      fullscreen: () => undefined,
      showControls: () => undefined,
      feedback: (rating) => toolUi.set({ panel: 'feedback', rating: rating ?? toolUi.get().rating }),
      setLang: (code) => {
        const url = new URL(window.location.href);
        if (url.pathname.startsWith('/dev/')) {
          url.searchParams.set('lang', code);
          url.searchParams.set('open', 'language');
          window.location.assign(url.toString());
        } else if (isLocale(code)) window.location.assign(`${localePath(code, '/')}?open=language`);
      },
      update: (patch: Partial<IToolSettings>) => updateSettings(patch),
    };
  }, [setTheme]);

  const actions: IToolActions = useMemo(
    () => ({
      ...a,
      fullscreen: () => {
        if (fs.toggle(root) && !fs.on) idle.rest();
      },
      showControls: () => idle.wake(),
    }),
    [a, fs, root, idle],
  );

  // First paint: the address options (?preset, ?face, ?vibe, ?autostart, ?until, ?open) and an optional first panel.
  // They are read once and taken off the address, so a reload or a copied link never applies them again.
  useEffect(() => {
    if (initialView) toolUi.open(initialView);
    if (!readQuery) return;
    const { pathname, search, hash, href } = window.location;
    const q = readToolQuery(search);
    const clean = stripToolQuery(href);
    if (clean !== `${pathname}${search}${hash}`) window.history.replaceState(null, '', clean);
    if (q.open) toolUi.open(q.open);
    if (q.face) updateSettings({ face: glanceFace(q.face) });
    if (q.vibe) updateSettings({ vibe: q.vibe });
    if (q.chime !== undefined) updateSettings({ chime: q.chime ? 'two' : 'off' });
    // A session that came back after a reload keeps its own length and end time.
    if (isLive(wake.getSnapshot().state)) return;
    if (q.totalSec !== undefined) {
      wake.setLength(q.totalSec);
      updateSettings({ totalSec: q.totalSec });
    }
    if (q.untilAt && q.autostart === false) toolUi.set({ untilAt: q.untilAt });
    else if (q.untilAt) wake.until(q.untilAt);
    else if (q.autostart) wake.start(q.totalSec ?? latest.current.settings.totalSec);
  }, [initialView, readQuery]);

  // A tap on the start button before the tool was ready starts the session now, once.
  useEffect(() => {
    const html = document.documentElement;
    if (!html.hasAttribute(START_QUEUED)) return;
    html.removeAttribute(START_QUEUED);
    const s = wake.getSnapshot().state;
    if (s === 'idle' || s === 'ended' || s === 'unsupported') wake.start(latest.current.settings.totalSec);
  }, []);

  useEffect(() => {
    const offs = [
      wake.on('extended', ({ sec, endsAt: end }) => {
        const l = latest.current;
        const s = wake.getSnapshot();
        const added = l.durLong(sec);
        showExtended(
          s.state === 'paused'
            ? l.tt('added', { dur: added, left: l.dur(remainSec(s)) })
            : l.t('toast.extended', { dur: added, time: l.until(end + (toolUi.get().qa.offsetMs ?? 0)) }),
          l.t('toast.undo'),
          () => wake.undoExtend(),
        );
      }),
      wake.on('ended', () => {
        playChime(latest.current.settings.chime);
        if (firstDone()) toolUi.set({ first: true });
      }),
      wake.on('finished', (f) => {
        const l = latest.current.settings;
        if (f.awakeSec >= 60) countSession();
        addHistory({
          label: l.label,
          icon: iconForLabel(l.label, f.totalSec),
          face: l.face,
          startedAt: f.startedAt,
          endedAt: f.endedAt,
          totalSec: f.totalSec,
          awakeSec: f.awakeSec,
          reason: f.reason,
        });
      }),
    ];
    return () => {
      for (const off of offs) off();
    };
  }, []);

  // Leaving Time's up (a new start or a stop) puts the first-session question away for good. A session that begins
  // ends the Undo of the one before.
  useEffect(() => {
    if (st !== 'ended' && toolUi.get().first && !ui.qa.first) toolUi.set({ first: false });
    if (live) clearShort('stopped');
  }, [st, live, ui.qa.first]);

  // A typed end time is used up once a session runs or the time has passed.
  const passed = useWakeValue((s) => untilAt !== null && (s.now || Date.now()) >= untilAt);
  useEffect(() => {
    if (untilAt !== null && (passed || isAwake(st))) toolUi.set({ untilAt: null });
  }, [untilAt, passed, st]);

  // A new build announces itself; the message offers a reload that keeps the session.
  useEffect(() => {
    const onUpdate = () => toolUi.set({ update: true });
    window.addEventListener(UPDATE_EVENT, onUpdate);
    const stop = watchForUpdate();
    return () => {
      window.removeEventListener(UPDATE_EVENT, onUpdate);
      stop();
    };
  }, []);

  // Resting controls are inert; focus left on one moves to the stage, so the keys keep working.
  useLayoutEffect(() => {
    const active = document.activeElement;
    if (hidden && root?.contains(active) && active?.closest('[data-rests]'))
      root.querySelector<HTMLElement>(`#${STAGE_ID}`)?.focus({ preventScroll: true });
  }, [hidden, root]);

  // Pro switching on during a visit opens the thank-you panel once.
  const wasPro = useRef(pro.isPro);
  useEffect(() => {
    if (pro.isPro && !wasPro.current) toolUi.open('proDone');
    wasPro.current = pro.isPro;
  }, [pro.isPro]);

  // Sound keeps playing while a hidden tab waits for its tap: the session is still running, and the mini clock that
  // opens over other windows controls it.
  const sounding = isAwake(st) || st === 'needsyou';
  useEffect(() => {
    setAmbient(pro.mix, sounding && settings.ambientOn);
  }, [sounding, pro.mix, settings.ambientOn]);

  // What a screen reader hears when the session changes.
  const lastAnnounce = useRef(0);
  useEffect(() => {
    const an = snap.announce;
    if (!an || an.id === lastAnnounce.current) return;
    lastAnnounce.current = an.id;
    const end = an.endsAt === null ? '' : until(an.endsAt + offset);
    const text: Record<typeof an.kind, string> = {
      start: end ? t('an.start', { time: end }) : t('an.startOpen'),
      extend: t('an.extend', { dur: durLong(an.extendSec), time: end }),
      lowtime: t('an.low'),
      hidden: t('an.hidden'),
      refused: t('an.refused', { reason: t(`reason.${reason}`) }),
      paused: snap.endsAt === null ? t('an.pausedOpen') : t('an.paused', { dur: dur(remainSec(wake.getSnapshot())) }),
      ended: t('an.ended'),
    };
    setAnnounce(text[an.kind]);
  }, [snap, until, dur, durLong, t, offset, reason]);

  const closeBanner = useCallback((kind: TBannerKind) => {
    if (kind === 'fallback') {
      closeVideoTip();
      setVideoSeen(true);
    } else if (kind === 'first') toolUi.set({ first: false });
    else toolUi.set({ closed: [...toolUi.get().closed, kind] });
  }, []);

  const lowFrame = H <= LOW_H && W >= LOW_W;
  const g: IGlance = {
    lang,
    t,
    fmt,
    device,
    phone,
    W,
    H,
    faceTheme,
    themeChoice,
    settings,
    ui,
    presets,
    history,
    pro,
    journey,
    st,
    isSet,
    hidden,
    still,
    dim,
    fullscreen: fs.on,
    canFullscreen: fs.can,
    panel,
    total,
    untilAt,
    indef,
    offset,
    startedAt: snap.startedAt,
    endedAt: snap.endedAt,
    checkedAt: snap.checkedAt ?? null,
    face: glanceFace(settings.face),
    reason,
    banner,
    closeBanner,
    step: calm ? CALM_STEP_SEC : STEP_SEC,
    topH: phone || lowFrame ? 0 : 76,
    root,
    time,
    until,
    dur,
    durLong,
    faceName,
    tf,
    a: actions,
  };

  useKeys(g);

  const room = roomFor(panel, W, H);
  const assertive =
    st === 'blocked' && announce !== '' && announce === t('an.refused', { reason: t(`reason.${reason}`) });

  return (
    <ToolContext.Provider value={g}>
      <div
        className="tm-frame"
        data-mode={isSet || st === 'ended' ? 'ready' : 'run'}
        data-panel={panel === 'none' ? undefined : panel}
        data-full={fs.on ? '' : undefined}
        data-resting={hidden ? '' : undefined}
      >
        <Backdrop />
        <TopBar />
        <div
          className="tm-body"
          style={
            {
              paddingInlineEnd: room.end || undefined,
              paddingBottom: room.bottom || undefined,
              '--shift': `${shift[0]}px ${shift[1]}px`,
            } as CSSProperties
          }
        >
          <Stage />
        </div>
        <TabBar />
        <ControlsCatcher />
        <ShortMessage />
      </div>
      <LazyPanels />
      <LazyPalette />
      <Surfaces />
      <TabTitle />
      <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {assertive ? '' : announce}
      </span>
      <span className="sr-only" role="alert" aria-live="assertive" aria-atomic="true">
        {assertive ? announce : ''}
      </span>
      {qa ? <QaBridge /> : null}
    </ToolContext.Provider>
  );
}
