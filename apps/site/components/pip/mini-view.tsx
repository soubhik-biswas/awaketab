'use client';

import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  ArrowUpLeft,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Play,
  RotateCcw,
  Square,
  Undo2,
  Volume2,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Sign } from '@/components/daylight/sign';
import { WindowLight } from '@/components/daylight/window-light';
import { Face, type TFaceId, type TFaceTheme } from '@/components/face';
import { useReducedMotion } from '@/components/face/use-reduced-motion';
import { DOT, useSurfaceWords } from '@/components/pip/words';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { TMiniSize } from '@/lib/surfaces/pip';
import { digits, shortDuration, signOf, surfaceLight, type ISurfaceView } from '@/lib/surfaces/session';
import { clockTime } from '@/lib/tool/clock';
import type { TToolLang } from '@/lib/tool/strings';
import type { TBlockReason } from '@/lib/tool/ui';

export interface IMiniSound {
  on: boolean;
  name: string;
  toggle: () => void;
  step: (dir: 1 | -1) => void;
}

// What the window that shows the view can do; a missing action hides its button.
export interface IMiniActions {
  pause?: () => void;
  resume?: () => void;
  extend?: () => void;
  undo?: () => void;
  stop?: () => void;
  start?: () => void;
  // The length `start` runs, for its label; 0 has no end.
  startSec?: number;
  retry?: () => void;
  fix?: () => void;
  back?: () => void;
  sound?: IMiniSound | null;
}

interface IMiniViewProps {
  view: ISurfaceView;
  theme: TFaceTheme;
  face: TFaceId;
  lang: TToolLang;
  fmt: 12 | 24;
  now: number;
  size: TMiniSize;
  reason?: TBlockReason;
  // `resize` is false when the person already changed the window by its edge.
  onSize?: (size: TMiniSize, resize: boolean) => void;
  // Given by a window of its own: it also turns on that window's keys (Space, +, P, Esc).
  onClose?: () => void;
  actions: IMiniActions;
  leaving?: boolean;
  className?: string;
}

export const MINI_CLOSE_MS = 220;
const STOP_ASK_MS = 6000;
const ADDED_MS = 6000;
const FACE_RATIO = 0.875;
const FACE_MIN = 88;

const FADE = 'transition-opacity duration-(--time-quick) ease-out starting:opacity-0';
const WRAP = 'min-w-0 leading-[1.15] text-balance whitespace-normal';
const SMALL_ACT = cn(WRAP, 'max-w-28 px-3 text-[15px]');
const ROW_ACT = cn(WRAP, 'min-h-12 px-2');
const SECOND_ACT = cn(WRAP, 'px-2 text-[15px]');

// Timers of the element's own window: the tab behind the mini clock is hidden, and its timers are slowed down.
const windowOf = (el: HTMLElement): Window & typeof globalThis => el.ownerDocument.defaultView ?? window;

function useBox(el: HTMLElement | null): { w: number; h: number } {
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    if (!el) return;
    const read = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      setBox((b) => (b.w === w && b.h === h ? b : { w, h }));
    };
    read();
    const ro = new (windowOf(el).ResizeObserver)(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return box;
}

// Calls `done` once `ms` after `mark` was set.
function useExpiry(el: HTMLElement | null, mark: unknown, ms: number, done: () => void): void {
  const onDone = useRef(done);
  useEffect(() => {
    onDone.current = done;
  });
  useEffect(() => {
    if (!el || !mark) return;
    const win = windowOf(el);
    const id = win.setTimeout(() => onDone.current(), ms);
    return () => win.clearTimeout(id);
  }, [el, mark, ms]);
}

// The words wrap after the dot, never inside a half when there is room.
function Status({ text, alert, className }: { text: string; alert: boolean; className?: string }) {
  const parts = text.split(DOT);
  return (
    <span key={alert ? 'alert' : 'status'} role={alert ? 'alert' : 'status'} className={className}>
      {parts.map((part, i) => (
        <Fragment key={i}>
          <span className="inline-block">{i < parts.length - 1 ? `${part} ·` : part}</span>{' '}
        </Fragment>
      ))}
    </span>
  );
}

// The words on the clock face itself. English is drawn into the faces, so it is replaced only where it would be wrong.
function useFaceWords(
  view: ISurfaceView,
  until: string | null,
  lang: TToolLang,
  fmt: 12 | 24,
): { top?: string; end?: string } {
  const tf = useTranslations('face.t');
  const tg = useTranslations('tool.glance.face');
  const en = lang === 'en';
  const end = until ? tf('end.until', { time: until }) : tf('end.indef');
  switch (view.label) {
    case 'hidden':
    case 'needsyou':
      return { top: tf('top.blocked'), end };
    case 'awake':
    case 'fallback':
      if (en) return view.endsAt !== null && until !== clockTime(view.endsAt, lang, fmt) ? { end } : {};
      return { top: until ? tg('left') : tf('top.awakeFor'), end };
    case 'ended':
      if (en) return {};
      return { top: tf('top.up'), end: view.endedAt ? tf('end.ended', { time: view.endedAt }) : undefined };
    case 'idle':
      return en ? {} : { top: tg('ready') };
    default:
      return en ? {} : { top: tf(`top.${view.label}`), end };
  }
}

function SoundKey({ label, run, children }: { label: string; run: () => void; children: ReactNode }) {
  return (
    <Button variant="ghost" size="icon" aria-label={label} title={label} onClick={run}>
      {children}
    </Button>
  );
}

function SoundRow({ sound, onOff }: { sound: IMiniSound; onOff: () => void }) {
  const t = useTranslations('surfaces.pip');
  return (
    <div
      role="group"
      aria-label={t('soundName')}
      className={cn('flex items-center rounded-control bg-sheet shadow-[inset_0_0_0_1.5px_var(--edge)]', FADE)}
    >
      <SoundKey label={t('soundPrev')} run={() => sound.step(-1)}>
        <ChevronLeft />
      </SoundKey>
      <span aria-live="polite" className="min-w-0 flex-1 text-center text-[15px] leading-[1.2] font-semibold">
        {sound.name}
      </span>
      <SoundKey label={t('soundPause')} run={onOff}>
        <Pause className="fill-current" />
      </SoundKey>
      <SoundKey label={t('soundNext')} run={() => sound.step(1)}>
        <ChevronRight />
      </SoundKey>
    </div>
  );
}

// The mini clock's content, for the floating window, the popup and the dev preview. Small is the time, the state and
// one button; large adds the face and every control. Either reflows to the window it is given.
export function MiniView({
  view,
  theme,
  face,
  lang,
  fmt,
  now,
  size,
  reason = 'unknown',
  onSize,
  onClose,
  actions: a,
  leaving = false,
  className,
}: IMiniViewProps) {
  const t = useTranslations('surfaces');
  const tm = useTranslations('surfaces.daylight.mini');
  const words = useSurfaceWords()(view, { now, lang, fmt, reason });
  const reduced = useReducedMotion();
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const { w, h } = useBox(root);
  const room = useBox(slot);
  useLayoutEffect(() => {
    if (!root || !slot) return;
    const top = slot.getBoundingClientRect().top - root.getBoundingClientRect().top;
    root.style.setProperty('--veil-top', `${Math.round(top)}px`);
    root.style.setProperty('--veil-bottom', `${Math.round(top + room.h)}px`);
  }, [root, slot, room.h, h]);
  const [asking, setAsking] = useState(false);
  const [added, setAdded] = useState<{ from: number | null } | null>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  const stopRef = useRef<HTMLButtonElement>(null);
  const plusRef = useRef<HTMLButtonElement>(null);
  const soundRef = useRef<HTMLButtonElement>(null);
  // The layout whose size button was pressed, so focus can move to the other one's when it appears.
  const sizedFrom = useRef<TMiniSize | null>(null);

  const { label, live } = view;
  const measured = w > 0;
  const roomy = w >= 220 && h >= 176;
  const layout: TMiniSize = !measured ? size : size === 'expanded' && roomy ? 'expanded' : 'compact';

  // The layout that is leaving stays drawn for the length of the crossfade.
  const [shown, setShown] = useState<TMiniSize>(layout);
  const [past, setPast] = useState<TMiniSize | null>(null);
  if (shown !== layout) {
    setPast(shown);
    setShown(layout);
  }
  useExpiry(root, past, MINI_CLOSE_MS, () => setPast(null));

  // A small window pulled larger by its edge gets the large layout.
  const wasRoomy = useRef(false);
  useEffect(() => {
    if (!measured) return;
    if (roomy && !wasRoomy.current && size === 'compact') onSize?.('expanded', false);
    wasRoomy.current = roomy;
  }, [measured, roomy, size, onSize]);

  const awake = label === 'awake' || label === 'fallback';
  const tap = label === 'needsyou' || label === 'hidden';
  const running = awake || label === 'paused';
  const timed = running || tap || label === 'starting';
  const seconds = view.indef ? (view.elapsed ?? 0) : view.remain;
  const time = timed ? digits(seconds) : null;
  const sign = signOf(view);
  const alert = label === 'blocked';

  const plus = added !== null && running && view.endsAt !== added.from;
  useExpiry(root, added, ADDED_MS, () => setAdded(null));
  const extend =
    a.extend && running && view.canExtend
      ? () => {
          setAdded({ from: view.endsAt });
          a.extend?.();
        }
      : null;
  const undo =
    a.undo && plus
      ? () => {
          setAdded(null);
          a.undo?.();
          plusRef.current?.focus();
        }
      : null;
  const status = !plus
    ? words.status
    : label === 'paused' || !words.until
      ? tm('addedPaused', { dur: words.left })
      : tm('added', { time: words.until });

  const ask = asking && live && Boolean(a.stop);
  const closeAsk = () => {
    const inside = root?.contains(root.ownerDocument.activeElement) ?? false;
    setAsking(false);
    if (inside && root) windowOf(root).setTimeout(() => stopRef.current?.focus(), 0);
  };
  useExpiry(root, asking, STOP_ASK_MS, closeAsk);
  useEffect(() => {
    if (ask) keepRef.current?.focus();
  }, [ask]);

  const again = a.start ? (a.startSec ? tm('againFor', { dur: shortDuration(a.startSec, t) }) : t('pip.again')) : '';
  const resume = tap ? (a.retry ?? a.resume) : a.resume;
  const space = awake ? a.pause : label === 'paused' || tap ? resume : label === 'ended' ? a.start : undefined;

  const keys = useRef<{ space?: () => void; plus: (() => void) | null; esc: (() => void) | null }>({
    plus: null,
    esc: null,
  });
  useEffect(() => {
    keys.current = { space, plus: extend, esc: ask ? closeAsk : null };
  });
  useEffect(() => {
    if (!root || !onClose) return;
    const win = windowOf(root);
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      // The target lives in the mini window's own realm, so it is not an instance of this window's HTMLElement.
      const target = e.target as Partial<Pick<Element, 'closest'>> | null;
      const onButton = typeof target?.closest === 'function' && target.closest('button') !== null;
      if (e.key === 'p' || e.key === 'P') onClose();
      else if (e.key === '+') keys.current.plus?.();
      else if (e.key === 'Escape') keys.current.esc?.();
      else if (e.key === ' ' && !onButton && keys.current.space) {
        e.preventDefault();
        keys.current.space();
      }
    };
    win.addEventListener('keydown', onKey);
    return () => win.removeEventListener('keydown', onKey);
  }, [root, onClose]);

  const sizeButton = (from: TMiniSize) => {
    if (!onSize) return null;
    const small = from === 'compact';
    const name = small ? t('pip.bigger') : t('pip.smaller');
    return (
      <Button
        ref={(el) => {
          if (!el || !sizedFrom.current || from !== layout || from === sizedFrom.current) return;
          sizedFrom.current = null;
          el.focus();
        }}
        variant="ghost"
        size="icon"
        aria-label={name}
        title={name}
        onClick={() => {
          sizedFrom.current = from;
          onSize(small ? 'expanded' : 'compact', true);
        }}
      >
        {small ? <Maximize2 /> : <Minimize2 />}
      </Button>
    );
  };

  const smallAct = (() => {
    if (undo)
      return (
        <Button variant="secondary" className={SMALL_ACT} onClick={undo}>
          {tm('undo')}
        </Button>
      );
    if (awake && a.pause)
      return (
        <Button size="icon" aria-label={t('pip.pause')} title={t('pip.pause')} onClick={a.pause}>
          <Pause className="fill-current" />
        </Button>
      );
    if (label === 'paused' && a.resume)
      return (
        <Button size="icon" aria-label={t('pip.resume')} title={t('pip.resume')} onClick={a.resume}>
          <Play className="fill-current" />
        </Button>
      );
    const act: [string, (() => void) | undefined] | null = tap
      ? [t('pip.resume'), resume]
      : label === 'blocked' || label === 'unsupported'
        ? [tm('fix'), a.fix]
        : label === 'ended'
          ? [t('pip.again'), a.start]
          : label === 'idle'
            ? [t('pip.back'), a.back]
            : null;
    return act?.[1] ? (
      <Button className={SMALL_ACT} onClick={act[1]}>
        {act[0]}
      </Button>
    ) : null;
  })();
  const smallHasSize = w >= 380 || (!undo && (running || label === 'starting') && (w === 0 || w >= 270));

  const compact = (
    <div className="flex h-full items-center gap-2 ps-3 pe-2">
      <div className="min-w-0 flex-1">
        {time ? (
          <>
            <p className="flex items-center gap-2 text-[36px] leading-none font-semibold tracking-[-0.03em] whitespace-nowrap">
              <Sign state={sign} className="size-6" />
              <span role="timer">{time}</span>
            </p>
            <Status
              text={status}
              alert={alert}
              className={cn('mt-1 block text-[13px] leading-4 font-semibold', h > 0 && h < 64 && 'sr-only')}
            />
          </>
        ) : (
          <p className="flex items-center gap-2 text-[17px] leading-[1.25] font-semibold">
            <Sign state={sign} className="size-6" />
            <Status text={status} alert={alert} className="min-w-0" />
          </p>
        )}
      </div>
      <div className="flex flex-none items-center">
        {smallAct}
        {smallHasSize ? sizeButton('compact') : null}
      </div>
    </div>
  );

  const why = tap ? tm('why.tap') : label === 'blocked' ? tm(`why.${reason}`) : null;
  const sound = a.sound && running ? a.sound : null;
  const tall = !measured || h >= 300;
  const stopButton = a.stop ? (
    <Button key="stop" ref={stopRef} variant="secondary" className={ROW_ACT} onClick={() => setAsking(true)}>
      <Square className="fill-current" />
      {t('widgets.stop')}
    </Button>
  ) : null;

  const mainRow = (() => {
    switch (label) {
      case 'awake':
      case 'fallback':
        return [
          a.pause ? (
            <Button key="pause" className={ROW_ACT} onClick={a.pause}>
              <Pause className="fill-current" />
              {t('pip.pause')}
            </Button>
          ) : null,
          stopButton,
        ];
      case 'paused':
      case 'hidden':
      case 'needsyou':
        return [
          resume ? (
            <Button key="resume" className={ROW_ACT} onClick={resume}>
              <Play className="fill-current" />
              {t('pip.resume')}
            </Button>
          ) : null,
          stopButton,
        ];
      case 'blocked':
        return [
          a.fix ? (
            <Button key="fix" className={ROW_ACT} onClick={a.fix}>
              {tm('fix')}
            </Button>
          ) : null,
          a.retry ? (
            <Button key="retry" variant="secondary" className={ROW_ACT} onClick={a.retry}>
              {t('pip.retry')}
            </Button>
          ) : (
            stopButton
          ),
        ];
      case 'unsupported':
        return [
          a.fix ? (
            <Button key="fix" className={ROW_ACT} onClick={a.fix}>
              {tm('fix')}
            </Button>
          ) : null,
        ];
      case 'ended':
        return [
          a.start ? (
            <Button key="again" className={ROW_ACT} onClick={a.start}>
              <RotateCcw />
              {again}
            </Button>
          ) : null,
        ];
      case 'starting':
        return [stopButton];
      default:
        return [
          a.start ? (
            <Button key="start" className={ROW_ACT} onClick={a.start}>
              <Play className="fill-current" />
              {t('widgets.start')}
            </Button>
          ) : null,
        ];
    }
  })().filter((b) => b !== null);

  const secondRow = [
    extend ? (
      <Button key="plus" ref={plusRef} variant="secondary" className={SECOND_ACT} onClick={extend}>
        <span aria-hidden="true">{t('widgets.extend')}</span>
        <span className="sr-only">{t('widgets.extendLabel')}</span>
      </Button>
    ) : null,
    undo ? (
      <Button key="undo" variant="secondary" className={SECOND_ACT} onClick={undo}>
        <Undo2 />
        {tm('undo')}
      </Button>
    ) : sound ? (
      <Button
        key="sound"
        ref={soundRef}
        variant="secondary"
        aria-pressed={sound.on}
        aria-label={`${tm('sound')}: ${sound.name}`}
        className={SECOND_ACT}
        onClick={sound.toggle}
      >
        {sound.on ? <Volume2 /> : <Music />}
        {tm('sound')}
      </Button>
    ) : null,
  ].filter((b) => b !== null);

  const facePx = Math.floor(Math.min(room.w, room.h / FACE_RATIO));
  const labels = useFaceWords(view, words.until, lang, fmt);

  const expanded = (
    <div className="flex h-full flex-col gap-2 px-3 pt-1 pb-3">
      <div className="-mx-2 flex min-h-11 flex-none items-center justify-between">
        {a.back ? (
          <Button variant="ghost" className={cn(WRAP, 'text-start text-[15px]')} onClick={a.back}>
            <ArrowUpLeft />
            {t('pip.back')}
          </Button>
        ) : (
          <span />
        )}
        {sizeButton('expanded')}
      </div>
      <p className="-mt-2 flex-none text-center text-[17px] leading-[1.3] font-semibold text-balance">
        <Sign state={sign} className="me-2 inline-block size-5 align-[-3px]" />
        <Status text={status} alert={alert} />
      </p>
      <div ref={setSlot} className="relative min-h-0 flex-1">
        <div role="timer" aria-label={time ?? status} className="absolute inset-0 flex items-center justify-center">
          {facePx >= FACE_MIN ? (
            <div aria-hidden="true">
              <Face
                face={face}
                theme={theme}
                state={view.face}
                needs={view.needs}
                size={facePx}
                remain={seconds}
                total={view.total || 3600}
                nowSec={view.nowSec}
                indef={view.indef}
                fmt={fmt}
                lblTop={labels.top}
                lblEnd={labels.end}
                bare
                motion="auto"
              />
            </div>
          ) : time && room.h >= 28 ? (
            <span className="text-[36px] leading-none font-semibold tracking-[-0.03em]">{time}</span>
          ) : null}
        </div>
      </div>
      {ask ? (
        <div
          role="group"
          aria-label={t('pip.stopAsk')}
          className="grid flex-none gap-1 text-center transition-opacity duration-(--time-panel) ease-out starting:opacity-0"
        >
          <p className="text-[19px] leading-[1.3] font-semibold text-balance">{t('pip.stopAsk')}</p>
          {awake && words.until && tall ? (
            <p className="text-[15px] leading-[1.35] text-balance">{tm('stopUntil', { time: words.until })}</p>
          ) : null}
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button ref={keepRef} className={ROW_ACT} onClick={closeAsk}>
              {t('pip.stopNo')}
            </Button>
            <Button
              variant="destructive"
              className={ROW_ACT}
              onClick={() => {
                setAsking(false);
                a.stop?.();
              }}
            >
              <Square className="fill-current" />
              {t('pip.stopYes')}
            </Button>
          </div>
        </div>
      ) : (
        <div role="group" aria-label={t('pip.controls')} className="grid flex-none gap-2">
          {sound?.on && tall ? (
            <SoundRow
              sound={sound}
              onOff={() => {
                sound.toggle();
                soundRef.current?.focus();
              }}
            />
          ) : null}
          {why && tall ? <p className="text-center text-[15px] leading-[1.35] text-balance">{why}</p> : null}
          {mainRow.length > 0 ? (
            <div className={cn('grid gap-2', mainRow.length > 1 && 'grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]')}>
              {mainRow}
            </div>
          ) : null}
          {tall && secondRow.length > 0 ? (
            <div className={cn('grid gap-2', secondRow.length > 1 && 'grid-cols-2')}>{secondRow}</div>
          ) : null}
        </div>
      )}
    </div>
  );

  const open = surfaceLight(view, reduced ? 60 : 30);
  // Half-open slats would run through the words, so they stay beside the clock, or away when there is none.
  const slats = open.slat < 0.9;
  const light = slats && (layout === 'compact' || facePx < FACE_MIN) ? { ...open, glow: 0 } : open;
  const layers = past && past !== layout ? [past, layout] : [layout];

  return (
    <section
      ref={setRoot}
      data-slot="mini-view"
      data-state={sign}
      data-size={layout}
      aria-label={t('pip.region')}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !ask) return;
        e.preventDefault();
        e.stopPropagation();
        closeAsk();
      }}
      className={cn(
        'relative isolate box-border h-full w-full overflow-hidden bg-[linear-gradient(100deg,var(--wall),var(--wall-hi))] font-sans text-ink tabular-nums [--hole:var(--wall-hi)]',
        className,
      )}
    >
      <WindowLight
        {...light}
        glow={theme === 'oled' ? light.glow / 2 : light.glow}
        veil={slats ? 1 : 0}
        className={
          layout === 'expanded'
            ? '[--light-bar:12px] [--light-pane:100px] [--light-slat:22px] [--light-soft:2px]'
            : '[--light-bar:8px] [--light-pane:88px] [--light-slat:14px] [--light-soft:2px]'
        }
        style={{ '--w': `${w}px` } as CSSProperties}
      />
      {layers.map((l) => {
        const out = leaving || l !== layout;
        return (
          <div
            key={l}
            inert={l !== layout}
            className={cn('absolute inset-0 z-(--z-controls)', FADE, out && 'opacity-0')}
          >
            {l === 'compact' ? compact : expanded}
          </div>
        );
      })}
    </section>
  );
}
