'use client';

import { memo, useEffect, useState, type CSSProperties } from 'react';
import { WindowLight } from '@/components/daylight/window-light';
import { cn } from '@/lib/utils';
import type { TVibe, TVibeMotion } from '@/lib/tool/settings';
import type { TWakeState } from '@/lib/wake';
import { useGlance, useTickValue } from './context';
import { lightFor, stepped } from './fit';

const LIGHT_MS = 1200;
const DAWN_MS = 1800;
const DUSK_MS = 4000;

const awake = (st: TWakeState): boolean => st === 'running' || st === 'fallback';

// How long the light takes to reach its new place: dawn when a session begins, dusk when it ends, and its own pace
// for each step in between.
function lightTime(was: TWakeState, st: TWakeState): number {
  if (st === 'ended') return DUSK_MS;
  if (st === 'idle' || (awake(st) && (was === 'starting' || was === 'idle' || was === 'ended'))) return DAWN_MS;
  return LIGHT_MS;
}

function useLightTime(st: TWakeState): number {
  const [move, setMove] = useState({ st, ms: LIGHT_MS });
  if (move.st !== st) setMove({ st, ms: lightTime(move.st, st) });
  useEffect(() => {
    if (move.ms === LIGHT_MS) return;
    const id = setTimeout(() => setMove((m) => ({ ...m, ms: LIGHT_MS })), move.ms);
    return () => clearTimeout(id);
  }, [move]);
  return move.ms;
}

const vibeClass = (vibe: TVibe, motion: TVibeMotion, still: boolean): string =>
  cn(`vibe-${vibe}`, motion !== 'still' && 'vibe-moving', motion === 'lively' && 'vibe-lively', still && 'vibe-held');

// The window light behind the timer. Its left edge is the time that has passed, its blinds are the state.
export const Backdrop = memo(function Backdrop() {
  const g = useGlance();
  const { st, still, dim, settings } = g;
  const { vibe, motion } = settings;
  const share = useTickValue((tick) => stepped(tick.passed, tick.span, g.step));
  const { p, slat, glow } = lightFor(st, share);
  // The studio's room glow is 70 at rest.
  const strength = Math.min(1, glow * (g.pro.studio.glow / 70) * (dim ? 0.5 : 1));
  const ms = useLightTime(st);
  const [stack, setStack] = useState<{ now: TVibe; was: TVibe | null }>({ now: vibe, was: null });
  if (stack.now !== vibe) setStack({ now: vibe, was: stack.now });
  useEffect(() => {
    if (!stack.was) return;
    const id = setTimeout(() => setStack((s) => ({ ...s, was: null })), LIGHT_MS + 100);
    return () => clearTimeout(id);
  }, [stack]);
  // In one fixed order, so changing back halfway turns the two lights around instead of starting them again.
  const shown = stack.was ? [stack.was, stack.now].sort() : [stack.now];
  return shown.map((v) => (
    <WindowLight
      key={v}
      p={p}
      slat={slat}
      glow={strength}
      veil={slat < 0.9 ? 1 : 0}
      className={cn(vibeClass(v, motion, still), stack.was && (v === stack.now ? 'tm-light-in' : 'tm-light-out'))}
      style={{ '--light-time': `${ms}ms` } as CSSProperties}
    />
  ));
});
