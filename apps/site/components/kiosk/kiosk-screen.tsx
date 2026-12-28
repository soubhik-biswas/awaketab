'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { WindowLight } from '@/components/daylight/window-light';
import { StateLine } from '@/components/embed/state-line';
import { Face } from '@/components/face';
import { useReducedMotion } from '@/components/face/use-reduced-motion';
import { HoldToLeave } from '@/components/kiosk/hold-to-leave';
import { WallPanel } from '@/components/kiosk/wall-panel';
import { WallFix, WallProblem, wallProblem } from '@/components/kiosk/wall-problem';
import { Button } from '@/components/ui/button';
import { formatTime } from '@/lib/format';
import { driftAt, NIGHT_WAKE_MS, RELOCK_MS, type IKioskConfig } from '@/lib/surfaces/kiosk';
import type { ISurfaceView } from '@/lib/surfaces/session';
import { cn } from '@/lib/utils';
import type { TWakeState } from '@/lib/wake';
import './wall.css';

// The languages that write the clock on a 24-hour dial whatever the setting says, as the tool does.
const DIAL_24: readonly string[] = ['de', 'es', 'fr', 'pt-br'];
const FACE_MAX = 1100;
const FACE_RATIO = 360 / 315;
const LONG_MESSAGE = 40;
const TV = { width: 1920, height: 1080 } as const;
// Under this width the preview leaves out the small print of the real screen.
const PREVIEW_SMALL = 480;

interface ILight {
  p: number;
  slat: number;
  glow: number;
}

// The edge moves in steps of a few pixels, so a wall that runs all day does not repaint its light every second.
function lightOf(state: TWakeState, view: ISurfaceView, reduced: boolean): ILight {
  if (state === 'idle') return { p: 0.5, slat: 0.2, glow: 0.85 };
  if (state === 'starting') return { p: 0.5, slat: 0.42, glow: 0.85 };
  if (state === 'blocked' || state === 'unsupported') return { p: 0, slat: 1, glow: 0 };
  if (state === 'ended') return { p: 0.94, slat: 1, glow: 0.7 };
  const step = reduced ? 60 : Math.min(60, Math.max(1, Math.round(view.total / 1000)));
  const left = Math.ceil(view.remain / step) * step;
  const p = view.indef || view.total <= 0 ? -0.12 : Math.min(1, Math.max(0, 1 - left / view.total));
  if (state === 'paused') return { p, slat: 0.5, glow: 0.8 };
  return { p, slat: 1, glow: state === 'needsyou' ? 0.4 : 0.93 };
}

function useBoxSize<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

// The largest face that fits the room the words leave.
function FitFace({ children }: { children: (size: number) => ReactNode }) {
  const [ref, { width, height }] = useBoxSize<HTMLDivElement>();
  const size = Math.floor(Math.min(width, height * FACE_RATIO, FACE_MAX));
  return (
    <div ref={ref} className="wall-clock">
      {size > 0 ? children(size) : null}
    </div>
  );
}

// While the wall is up, the page behind it is out of reach for the keyboard and for a screen reader.
function useAlone(ref: { current: HTMLElement | null }, on: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!on || !el) return;
    const before = document.activeElement;
    const behind = Array.from(document.body.children).filter(
      (c): c is HTMLElement => c instanceof HTMLElement && !c.contains(el) && !c.inert,
    );
    for (const c of behind) c.inert = true;
    el.focus({ preventScroll: true });
    return () => {
      for (const c of behind) c.inert = false;
      if (before instanceof HTMLElement) before.focus({ preventScroll: true });
    };
  }, [ref, on]);
}

// The wall as a 1920 × 1080 TV draws it, scaled to the box that holds it.
function PreviewTv({
  label,
  className,
  children,
}: {
  label: string;
  className?: string | undefined;
  children: (scale: number) => ReactNode;
}) {
  const [ref, { width }] = useBoxSize<HTMLDivElement>();
  const scale = width / TV.width;
  return (
    <div
      ref={ref}
      role="img"
      aria-label={label}
      className={cn(
        'relative box-border aspect-video w-full overflow-hidden rounded-control border-6 border-edge',
        className,
      )}
    >
      {scale > 0 ? (
        <div className="absolute top-0 left-0 origin-top-left" style={{ ...TV, transform: `scale(${scale})` }}>
          {children(scale)}
        </div>
      ) : null}
    </div>
  );
}

export interface IKioskScreenProps {
  config: IKioskConfig;
  view: ISurfaceView;
  // How many burn-in steps have passed: one every DRIFT_MS.
  shift: number;
  // The status outside the schedule's hours, when the screen may sleep.
  asleep?: string | null;
  // 1, or the night level from nightDim().
  dim?: number;
  fmt?: 12 | 24;
  onLeave: () => void;
  // "Change the setup"; without it that button leaves the wall like the other one.
  onSetup?: () => void;
  // The wall itself; without it, a scaled picture of the wall for the set-up page.
  fill?: boolean;
  className?: string;
}

// Wall mode: one clock, one message and a small status for a TV or a shared tablet. It drifts a few pixels every
// three minutes, dims at night until somebody touches it, and opens only after a three-second hold.
export function KioskScreen({
  config,
  view,
  shift,
  asleep = null,
  dim = 1,
  fmt = 12,
  onLeave,
  onSetup,
  fill = false,
  className,
}: IKioskScreenProps) {
  const t = useTranslations('surfaces.wall');
  const tg = useTranslations('tool.glance');
  const locale = useLocale();
  const reduced = useReducedMotion();
  const root = useRef<HTMLElement | null>(null);
  const [panel, setPanel] = useState<'unlocked' | 'fix' | null>(null);
  const [touches, setTouches] = useState(0);
  const [lit, setLit] = useState(false);
  const wasOpen = useRef(false);
  useAlone(root, fill);

  const problem = fill && asleep === null ? wallProblem(view) : null;
  if (panel === 'fix' && problem !== 'blocked') setPanel(null);

  useEffect(() => {
    if (panel === null) return;
    const id = window.setTimeout(() => setPanel(null), RELOCK_MS);
    return () => window.clearTimeout(id);
  }, [panel, touches]);

  useEffect(() => {
    if (touches === 0) return;
    const id = window.setTimeout(() => setLit(false), NIGHT_WAKE_MS);
    return () => window.clearTimeout(id);
  }, [touches]);

  useEffect(() => {
    if (wasOpen.current && panel === null) root.current?.focus({ preventScroll: true });
    wasOpen.current = panel !== null;
  }, [panel]);

  const touch = () => {
    setLit(true);
    setTouches((n) => n + 1);
  };

  const { kicker, msg, line } = config;
  const title = msg || kicker || line;
  const above = msg ? kicker : '';
  const below = title === line ? '' : line;
  const dial = fmt === 24 || DIAL_24.includes(locale) ? 24 : 12;
  const state: TWakeState = asleep === null ? view.wake : 'ended';

  // The set-up page's sample has no end time of its own, so it is read off the time left.
  const endOf = () => {
    const end = new Date();
    end.setHours(0, 0, view.nowSec + view.remain, 0);
    return formatTime(end, locale, fmt);
  };
  const until = view.until ?? (view.indef ? null : endOf());
  const words = (): string => {
    if (asleep !== null) return asleep;
    switch (view.wake) {
      case 'running':
        return until ? tg('pill.awake', { time: until }) : tg('pill.awakeOpen');
      case 'fallback':
        return until ? tg('pill.fallback', { time: until }) : tg('pill.fallbackOpen');
      case 'starting':
        return tg('pill.starting');
      case 'ended':
        return tg('pill.ended', { time: view.endedAt ?? '' });
      default:
        return tg('pill.idle');
    }
  };

  // The face's own words are English, so other languages get the tool's words and the reader's clock.
  const translated = locale !== 'en';
  const faceTop = translated && view.face === 'idle' ? tg('face.ready') : undefined;
  const faceLeft = translated && view.awake && view.until ? tg('face.left') : undefined;
  const faceEnd = translated && view.awake && view.until ? tg('pill.awake', { time: view.until }) : undefined;

  const level = panel !== null || lit ? 1 : dim;
  const Title = fill ? 'h1' : 'p';
  const hasWords = problem !== null || title !== '' || config.logo !== null;

  const room = (scale: number) => {
    const [dx, dy] = driftAt(shift);
    return (
      <>
        <div className="oled wall-black" aria-hidden="true" />
        <div className="wall-room" data-night={level < 1} style={{ opacity: level }}>
          <WindowLight {...lightOf(state, view, reduced)} />
          <div className="wall-body">
            <div
              className="wall-drift"
              data-words={hasWords}
              style={{ '--dx': `${dx / scale}px`, '--dy': `${dy / scale}px` } as CSSProperties}
            >
              {hasWords ? (
                <div className="wall-words">
                  {config.logo ? (
                    <img src={config.logo} alt="" referrerPolicy="no-referrer" decoding="async" className="wall-logo" />
                  ) : null}
                  {problem ? (
                    <WallProblem
                      problem={problem}
                      view={view}
                      kept={[above, title, below].filter(Boolean).join(' ')}
                      onFix={() => setPanel('fix')}
                    />
                  ) : title ? (
                    <>
                      {above ? <p className="wall-small text-ink-2">{above}</p> : null}
                      <Title className="wall-message" data-long={Array.from(title).length > LONG_MESSAGE}>
                        {title}
                      </Title>
                      {below ? <p className="wall-small">{below}</p> : null}
                    </>
                  ) : null}
                </div>
              ) : null}
              <FitFace>
                {(size) => (
                  <Face
                    face={config.face}
                    theme={config.screen}
                    state={view.face}
                    needs={view.needs}
                    size={size}
                    remain={view.remain}
                    total={view.total || 3600}
                    nowSec={view.nowSec}
                    indef={view.indef}
                    bare
                    fmt={dial}
                    lblTop={faceTop ?? faceLeft}
                    lblEnd={faceEnd}
                    motion="auto"
                  />
                )}
              </FitFace>
              <div className="wall-foot">
                {!fill && scale * TV.width >= PREVIEW_SMALL ? <span className="wall-leave">{t('leave')}</span> : null}
                {fill && panel === null ? <HoldToLeave onDone={() => setPanel('unlocked')} /> : null}
                {problem ? null : <StateLine state={state} text={words()} className="wall-status" />}
              </div>
            </div>
            {fill ? (
              <>
                <WallPanel
                  open={panel === 'unlocked'}
                  title={t('unlocked')}
                  body={t('unlockedBody')}
                  onClose={() => setPanel(null)}
                >
                  <Button type="button" size="md" onClick={() => setPanel(null)}>
                    {t('back')}
                  </Button>
                  <Button type="button" variant="secondary" size="md" onClick={onSetup ?? onLeave}>
                    {t('setup')}
                  </Button>
                  <Button type="button" variant="secondary" size="md" onClick={onLeave}>
                    {t('exit')}
                  </Button>
                </WallPanel>
                <WallFix open={panel === 'fix'} fmt={fmt} onClose={() => setPanel(null)} />
              </>
            ) : null}
          </div>
        </div>
      </>
    );
  };

  return fill ? (
    <main
      ref={root}
      tabIndex={-1}
      aria-label={title ? undefined : t('region')}
      data-locked={panel !== 'unlocked'}
      data-panel={panel ?? undefined}
      className={cn('wall-mode', config.screen, className)}
      onPointerDownCapture={touch}
      onKeyDownCapture={touch}
    >
      {room(1)}
    </main>
  ) : (
    <PreviewTv label={[t('preview'), title, words()].filter(Boolean).join('. ')} className={className}>
      {(scale) => <div className={cn('wall-mode', config.screen)}>{room(scale)}</div>}
    </PreviewTv>
  );
}
