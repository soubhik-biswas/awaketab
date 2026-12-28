'use client';

import { createContext, useContext, useMemo, useSyncExternalStore } from 'react';
import type { useTranslations } from 'next-intl';
import type { TFaceTheme } from '@/components/face';
import type { TGlanceFace } from '@/lib/tool/collections';
import type { TClockFmt } from '@/lib/tool/clock';
import type { IHistoryItem } from '@/lib/tool/history';
import type { IJourney } from '@/lib/tool/journey';
import type { IPreset } from '@/lib/tool/presets';
import type { IProSnapshot } from '@/lib/tool/pro';
import type { IToolSettings, TThemeChoice, TVibe, TVibeMotion } from '@/lib/tool/settings';
import type { TToolLang } from '@/lib/tool/strings';
import type { IToolUi, TBlockReason, TDevice, TPanel, TRating } from '@/lib/tool/ui';
import { secondsOfDay } from '@/lib/tool/clock';
import { elapsedSec, isLive, remainSec, useWake, wake, type IWakeSnapshot, type TWakeState } from '@/lib/wake';

export type TT = ReturnType<typeof useTranslations>;
export type TBannerKind = 'fallback' | 'conflict' | 'offline' | 'update' | 'first';

export interface IToolActions {
  start: () => void;
  toggle: () => void;
  pause: () => void;
  resume: () => void;
  // Stops the session and offers Undo for a moment.
  stop: () => void;
  extend: (sec: number) => void;
  shorten: (sec: number) => void;
  undo: () => void;
  // untilAt is an end typed as a time of day: it stands while the clock moves.
  setLength: (totalSec: number, untilAt?: number | null) => void;
  useFallback: () => void;
  checkAgain: () => void;
  takeOver: () => void;
  reload: () => void;
  open: (panel: TPanel) => void;
  close: () => void;
  setFace: (face: TGlanceFace) => void;
  setTheme: (choice: TThemeChoice) => void;
  setVibe: (vibe: TVibe) => void;
  setMotion: (motion: TVibeMotion) => void;
  applyPreset: (p: IPreset) => void;
  savePreset: () => void;
  fullscreen: () => void;
  showControls: () => void;
  feedback: (rating?: TRating) => void;
  setLang: (lang: string) => void;
  update: (patch: Partial<IToolSettings>) => void;
}

export interface IGlance {
  lang: TToolLang;
  t: TT;
  fmt: TClockFmt;
  device: TDevice;
  phone: boolean;
  W: number;
  H: number;
  faceTheme: TFaceTheme;
  themeChoice: TThemeChoice;
  settings: IToolSettings;
  ui: IToolUi;
  presets: IPreset[];
  history: IHistoryItem[];
  pro: IProSnapshot;
  journey: IJourney;
  st: TWakeState;
  isSet: boolean;
  hidden: boolean;
  still: boolean;
  dim: boolean;
  fullscreen: boolean;
  canFullscreen: boolean;
  panel: TPanel;
  total: number;
  untilAt: number | null;
  indef: boolean;
  offset: number;
  startedAt: number | null;
  endedAt: number | null;
  // Seconds between two moves of the light and the line.
  step: number;
  checkedAt: number | null;
  face: TGlanceFace;
  reason: TBlockReason;
  banner: TBannerKind | null;
  closeBanner: (kind: TBannerKind) => void;
  topH: number;
  root: HTMLDivElement | null;
  time: (ms: number) => string;
  until: (ms: number) => string;
  dur: (sec: number) => string;
  durLong: (sec: number) => string;
  faceName: (face: unknown) => string;
  tf: TT;
  a: IToolActions;
}

// The part of the tool that moves with the clock. Everything in IGlance holds still between real changes, so only
// what reads the clock is drawn again each second.
export interface ITick {
  snap: IWakeSnapshot;
  now: number;
  nowSec: number;
  remain: number;
  endsAt: number;
  // The whole length with added time and without pauses, and how much of it has passed.
  span: number;
  passed: number;
}

export const ToolContext = createContext<IGlance | null>(null);

export function useGlance(): IGlance {
  const ctx = useContext(ToolContext);
  if (!ctx) throw new Error('useGlance needs the tool');
  return ctx;
}

// idleSec is the length chosen before a session and untilAt an end typed as a time; offset moves the clock for the
// dev boards.
function tickOf(snap: IWakeSnapshot, idleSec: number, untilAt: number | null, offset: number): ITick {
  const now = (snap.now || Date.now()) + offset;
  const st = snap.state;
  const live = isLive(st);
  const indef = live ? snap.endsAt === null : untilAt === null && idleSec === 0;
  const span =
    live && snap.endsAt !== null && snap.startedAt !== null
      ? Math.max(1, Math.round((snap.endsAt - snap.startedAt - snap.pausedMs) / 1000))
      : live || st === 'ended'
        ? snap.totalSec
        : idleSec;
  const at = st === 'blocked' && snap.frozenAt ? { ...snap, now: snap.frozenAt } : snap;
  const remain = live ? (indef ? elapsedSec(snap) : remainSec(at)) : st === 'ended' ? 0 : idleSec;
  const passed = indef || !live ? 0 : Math.max(0, span - remain);
  // While the clock stands still the end moves along with now.
  const standing = snap.pausedAt !== null || st === 'blocked';
  const fixed = live ? (standing ? null : snap.endsAt) : untilAt;
  const endsAt = fixed === null ? now + (indef ? 0 : remain) * 1000 : fixed + offset;
  return { snap, now, nowSec: secondsOfDay(now), remain, endsAt, span, passed };
}

// A typed end is a whole minute away or more, so the clock shows whole minutes until the session starts.
export const secondsUntil = (untilAt: number, now: number): number =>
  Math.max(60, Math.ceil((untilAt - now) / 60_000) * 60);

const idleSec = (g: IGlance, snap: IWakeSnapshot): number =>
  g.untilAt === null ? g.settings.totalSec : secondsUntil(g.untilAt, snap.now || Date.now());

// The clock, every second: for the face and whatever else counts with it.
export function useTick(): ITick {
  const g = useGlance();
  const snap = useWake();
  const sec = idleSec(g, snap);
  return useMemo(() => tickOf(snap, sec, g.untilAt, g.offset), [snap, sec, g.untilAt, g.offset]);
}

// One value read from the clock (a formatted time, a flag): the caller is drawn again only when that value changes.
// The value must be a string, number or boolean.
export function useTickValue<T extends string | number | boolean>(select: (tick: ITick) => T): T {
  const g = useGlance();
  const read = (snap: IWakeSnapshot) => select(tickOf(snap, idleSec(g, snap), g.untilAt, g.offset));
  return useSyncExternalStore(
    wake.subscribe,
    () => read(wake.getSnapshot()),
    () => read(wake.getServerSnapshot()),
  );
}
