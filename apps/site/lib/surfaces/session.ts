import type { TFaceState } from '@/components/face';
import { formatTime, formatUntil, secondsSinceMidnight } from '@/lib/format';
import { elapsedSec, isAwake, isLive, remainSec, type IWakeSnapshot, type TWakeState } from '@/lib/wake';

type TSurfaceTone = 'lamp' | 'warning' | 'info' | 'destructive' | 'ended' | 'muted';
type TSurfaceLabel =
  'awake' | 'fallback' | 'starting' | 'paused' | 'hidden' | 'needsyou' | 'blocked' | 'unsupported' | 'ended' | 'idle';

export interface ISurfaceView {
  wake: TWakeState;
  face: TFaceState;
  label: TSurfaceLabel;
  tone: TSurfaceTone;
  solid: boolean;
  // True when a hidden tab let the lock go: pass it to <Face needs> so the face never says paused.
  needs?: boolean;
  live: boolean;
  awake: boolean;
  canExtend: boolean;
  remain: number;
  // Seconds awake so far, which a session with no end shows instead of the time left.
  elapsed?: number;
  total: number;
  indef: boolean;
  nowSec: number;
  endsAt: number | null;
  until: string | null;
  endedAt: string | null;
}

export const EXTEND_SEC = 900;

const FACE: Record<TWakeState, TFaceState> = {
  idle: 'idle',
  starting: 'starting',
  running: 'running',
  fallback: 'fallback',
  paused: 'paused',
  needsyou: 'paused',
  blocked: 'blocked',
  unsupported: 'unsupported',
  ended: 'up',
};

const TONE: Record<TSurfaceLabel, TSurfaceTone> = {
  awake: 'lamp',
  fallback: 'info',
  starting: 'info',
  paused: 'warning',
  hidden: 'warning',
  needsyou: 'warning',
  blocked: 'destructive',
  unsupported: 'info',
  ended: 'ended',
  idle: 'muted',
};

type TSnap = Pick<
  IWakeSnapshot,
  'state' | 'now' | 'totalSec' | 'endsAt' | 'pausedAt' | 'pauseReason' | 'endedAt' | 'mode'
> &
  Partial<Pick<IWakeSnapshot, 'startedAt' | 'pausedMs'>>;

function labelOf(s: TSnap, held: boolean): TSurfaceLabel {
  if (held && isLive(s.state) && s.pausedAt === null) return s.mode === 'video' ? 'fallback' : 'awake';
  switch (s.state) {
    case 'running':
      return 'awake';
    case 'fallback':
      return 'fallback';
    case 'starting':
      return 'starting';
    case 'paused':
      return 'paused';
    case 'needsyou':
      return 'needsyou';
    case 'blocked':
      return 'blocked';
    case 'unsupported':
      return 'unsupported';
    case 'ended':
      return 'ended';
    default:
      return 'idle';
  }
}

// One reading of the wake engine for the mini clock and widgets. `held` is a lock the surface holds itself (the
// mini clock's own window), which keeps the screen awake while the tab behind it is hidden.
export function surfaceView(s: TSnap, opts: { held?: boolean; locale?: string; fmt?: 12 | 24 } = {}): ISurfaceView {
  const locale = opts.locale ?? 'en';
  const fmt = opts.fmt;
  const now = s.now || Date.now();
  const label = labelOf(s, opts.held === true);
  const awake = label === 'awake' || label === 'fallback';
  const live = isLive(s.state);
  const face: TFaceState = awake ? (label === 'fallback' ? 'fallback' : 'running') : FACE[s.state];
  return {
    wake: s.state,
    face,
    label,
    tone: TONE[label],
    solid: awake,
    needs: label === 'needsyou',
    live,
    awake: awake || isAwake(s.state),
    canExtend: live && s.endsAt !== null,
    remain: remainSec({ ...s, now }),
    elapsed: live
      ? elapsedSec({ now, startedAt: s.startedAt ?? null, pausedAt: s.pausedAt, pausedMs: s.pausedMs ?? 0 })
      : 0,
    total: s.totalSec,
    indef: live ? s.endsAt === null : s.totalSec === 0,
    nowSec: secondsSinceMidnight(now),
    endsAt: live ? s.endsAt : null,
    until: live && s.endsAt !== null ? formatUntil(s.endsAt, s.pausedAt ?? now, { locale, fmt }) : null,
    endedAt: s.state === 'ended' && s.endedAt !== null ? formatTime(s.endedAt, locale, fmt) : null,
  };
}

const SIGN: Record<TSurfaceLabel, TWakeState> = {
  awake: 'running',
  fallback: 'fallback',
  starting: 'starting',
  paused: 'paused',
  hidden: 'needsyou',
  needsyou: 'needsyou',
  blocked: 'blocked',
  unsupported: 'unsupported',
  ended: 'ended',
  idle: 'idle',
};

// The state the words describe, which is awake while the mini clock's own window holds the lock.
export const signOf = (view: Pick<ISurfaceView, 'label'>): TWakeState => SIGN[view.label];

export interface ISurfaceLight {
  p: number;
  slat: number;
  glow: number;
}

// The window light for a reading. The edge moves in steps of `step` seconds; with no end it covers the wall.
export function surfaceLight(
  view: Pick<ISurfaceView, 'label' | 'remain' | 'total' | 'indef'>,
  step = 30,
): ISurfaceLight {
  const left = Math.ceil(view.remain / step) * step;
  const p = view.indef ? -0.12 : view.total > 0 ? Math.min(1, Math.max(0, 1 - left / view.total)) : 0;
  switch (view.label) {
    case 'awake':
    case 'fallback':
      return { p, slat: 1, glow: 0.93 };
    case 'starting':
      return { p, slat: 0.42, glow: 0.85 };
    case 'paused':
      return { p, slat: 0.5, glow: 0.8 };
    case 'hidden':
    case 'needsyou':
      return { p, slat: 1, glow: 0.4 };
    case 'ended':
      return { p: 0.94, slat: 1, glow: 0.7 };
    case 'idle':
      return { p: 0.5, slat: 0.2, glow: 0.85 };
    default:
      return { p: 0, slat: 1, glow: 0 };
  }
}

export function digits(sec: number): string {
  const total = Math.max(0, Math.ceil(sec));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const p = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${p(m)}:${p(total % 60)}` : `${p(m)}:${p(total % 60)}`;
}

type TUnitT = (key: 'unit.min' | 'unit.h') => string;

// The tool's short length, "38 min" or "1 h 20 min", in the reader's language.
export function shortDuration(sec: number, t: TUnitT): string {
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  if (!h) return `${String(Math.max(m, sec > 0 ? 1 : 0))} ${t('unit.min')}`;
  return m ? `${String(h)} ${t('unit.h')} ${String(m)} ${t('unit.min')}` : `${String(h)} ${t('unit.h')}`;
}
