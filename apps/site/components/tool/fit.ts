import type { TDevice, TPanel } from '@/lib/tool/ui';
import type { TWakeState } from '@/lib/wake';
import { PANEL_EDGE, panelBox } from './layout';

// The layout tiers: tablet from 600, tablet landscape from 900, desktop from 1200.
const TIER_MIN: Record<TDevice, number> = { phone: 0, tabletP: 600, tabletL: 900, desktop: 1200 };

export function deviceFor(w: number): TDevice {
  if (w >= TIER_MIN.desktop) return 'desktop';
  if (w >= TIER_MIN.tabletL) return 'tabletL';
  if (w >= TIER_MIN.tabletP) return 'tabletP';
  return 'phone';
}

// Under this height a frame at least LOW_W wide has no top bar: the clock stands beside the controls.
export const LOW_H = 480;
export const LOW_W = 520;

export interface IRoom {
  // What an open panel takes from the end side and from the bottom of the timer.
  end: number;
  bottom: number;
}

export function roomFor(panel: TPanel, W: number, H: number): IRoom {
  const box = panelBox(panel, W, H);
  if (!box) return { end: 0, bottom: 0 };
  if (box.kind === 'sheet') return { end: 0, bottom: box.size };
  return { end: Math.min(box.size + (W < 1200 ? 20 : PANEL_EDGE), W), bottom: 0 };
}

export interface ILight {
  p: number;
  slat: number;
  glow: number;
}

// How the light falls in each state. `passed` is the share of the session that has gone, 0 to 1.
export function lightFor(state: TWakeState, passed: number): ILight {
  const p = Math.min(1, Math.max(0, passed));
  switch (state) {
    case 'idle':
      return { p: 0.5, slat: 0.2, glow: 0.85 };
    case 'starting':
      return { p: 0.5, slat: 0.42, glow: 0.85 };
    case 'running':
    case 'fallback':
      return { p, slat: 1, glow: 0.93 };
    case 'paused':
      return { p, slat: 0.5, glow: 0.8 };
    case 'needsyou':
      return { p, slat: 1, glow: 0.4 };
    case 'blocked':
    case 'unsupported':
      return { p, slat: 1, glow: 0 };
    case 'ended':
      return { p: 0.94, slat: 1, glow: 0.7 };
  }
}

// The light and the line move every 30 seconds, not every second, and once a minute with reduced motion.
export const STEP_SEC = 30;
export const CALM_STEP_SEC = 60;

export function stepped(passed: number, span: number, step: number): number {
  if (span <= 0) return 0;
  return Math.min(1, (Math.floor(passed / step) * step) / span);
}
