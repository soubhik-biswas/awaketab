'use client';

import type { TFaceState } from '@/components/face';
import { Sign } from '@/components/daylight/sign';
import type { TWakeState } from '@/lib/wake';
import { useGlance, useTickValue, type IGlance, type ITick } from './context';

// How each session state is drawn on the face. A session that needs a tap borrows the paused drawing (amber, bars) but
// is never called paused.
export const FACE_STATE: Record<TWakeState, TFaceState> = {
  idle: 'idle',
  starting: 'starting',
  running: 'running',
  fallback: 'fallback',
  paused: 'paused',
  needsyou: 'paused',
  ended: 'up',
  blocked: 'blocked',
  unsupported: 'unsupported',
};

// Words and sign together, so no state reads by colour alone. Paused is only the person's own Pause.
export function pillText(g: IGlance, tick: Pick<ITick, 'now' | 'remain' | 'endsAt'>): string {
  const { t, st, indef } = g;
  const time = g.until(tick.endsAt);
  switch (st) {
    case 'idle':
      return t('pill.idle');
    case 'starting':
      return t('pill.starting');
    case 'running':
      return indef ? t('pill.awakeOpen') : t('pill.awake', { time });
    case 'fallback':
      return indef ? t('pill.fallbackOpen') : t('pill.fallback', { time });
    case 'paused':
      return indef ? t('pill.pausedOpen') : t('pill.paused', { dur: g.dur(tick.remain) });
    case 'needsyou':
      return t('pill.needsyou');
    case 'blocked':
      return t('pill.blocked', { reason: t(`reason.${g.reason}`) });
    case 'unsupported':
      return t('pill.unsupported');
    case 'ended':
      return t('pill.ended', { time: g.time(g.endedAt ?? tick.now) });
  }
}

// Long words break after the dot, never before it.
const afterDot = (text: string): string => text.replaceAll(' · ', '\u00a0· ');

export function StatusLine() {
  const g = useGlance();
  const text = useTickValue((tick) => pillText(g, tick));
  return (
    // Words to read, not a control: the announcer in the tool speaks the changes, so the line stays quiet.
    <p role="status" aria-live="off" className="tm-status">
      <Sign state={g.st} />
      <span>{afterDot(text)}</span>
    </p>
  );
}
