import type { ISession, TLockState } from '@awaketab/core';

export type TOrigin = 'user' | 'command' | 'autostart';

// The four things the popup, the pill and the toolbar badge can say.
export type TExtView = 'ready' | 'awake' | 'paused' | 'blocked';

export interface IBadge {
  text: string;
  bg: string;
  fg: string;
}

// The dark theme's signal colours on every toolbar, because an extension cannot tell the toolbar's own colour.
export const BADGE: Record<Exclude<TExtView, 'ready'>, { bg: string; fg: string }> = {
  awake: { bg: '#3DF58E', fg: '#12161D' },
  paused: { bg: '#FFC53D', fg: '#12161D' },
  blocked: { bg: '#FF6B81', fg: '#12161D' },
};

type TLiveSession = ISession & { status: 'active' | 'paused' };

export function isLive(session: ISession | null | undefined): session is TLiveSession {
  return session?.status === 'active' || session?.status === 'paused';
}

export function viewOf(lock: TLockState, session: ISession | null | undefined): TExtView {
  if (lock === 'denied' || lock === 'unsupported') return 'blocked';
  if (session?.status === 'paused') return 'paused';
  if (lock === 'held' && session?.status === 'active') return 'awake';
  return 'ready';
}

// The end time already includes every finished pause; a duration plan that is paused stands where the pause began.
export function remainingMs(session: ISession, now: number): number | null {
  if (session.endsAt === null) return null;
  const at =
    session.plan.type === 'duration' && session.status === 'paused' && session.pausedAt !== null
      ? session.pausedAt
      : now;
  return Math.max(0, session.endsAt - at);
}

export function totalMs(session: ISession): number | null {
  if (session.plan.type === 'duration') return session.plan.ms;
  if (session.endsAt === null) return null;
  return Math.max(1, session.endsAt - session.startedAt);
}

function minutesLeft(session: ISession, now: number): number | null {
  const rem = remainingMs(session, now);
  return rem === null ? null : Math.max(1, Math.ceil(rem / 60_000));
}

// Shape, colour and text together, never colour alone: minutes left (or ∞) while awake, II paused, ! blocked.
export function badgeOf(view: TExtView, session: ISession | null, now: number, showTime: boolean): IBadge | null {
  if (view === 'ready') return null;
  if (view === 'paused') return { text: 'II', ...BADGE.paused };
  if (view === 'blocked') return { text: '!', ...BADGE.blocked };
  const minutes = session ? minutesLeft(session, now) : null;
  let text = 'ON';
  if (showTime)
    text = minutes === null ? '∞' : minutes < 100 ? String(minutes) : `${String(Math.floor(minutes / 60))}h`;
  return { text, ...BADGE.awake };
}

export function originOf(session: ISession | null | undefined): TOrigin | null {
  const origin = session?.modeState.origin;
  return origin === 'user' || origin === 'command' || origin === 'autostart' ? origin : null;
}

// The tab a session belongs to, for release-when-hidden.
export function tabOf(session: ISession | null | undefined): { tabId: number; windowId: number } | null {
  const tabId = session?.modeState.tabId;
  const windowId = session?.modeState.windowId;
  return typeof tabId === 'number' && typeof windowId === 'number' ? { tabId, windowId } : null;
}

export function hiddenPause(session: ISession | null | undefined): boolean {
  return session?.status === 'paused' && session.modeState.hidden === true;
}

// The status words for each view, shared by the popup and the toolbar title.
export function pillCopy(
  view: TExtView,
  lock: TLockState,
  session: ISession | null,
  now: number,
): { key: string; vars?: { minutes: number } } {
  const minutes = session ? minutesLeft(session, now) : null;
  switch (view) {
    case 'awake':
      return minutes === null ? { key: 'ext.pill.awakeOpen' } : { key: 'ext.pill.awake', vars: { minutes } };
    case 'paused':
      if (hiddenPause(session)) return { key: 'ext.pill.hidden' };
      return minutes === null ? { key: 'ext.pill.pausedOpen' } : { key: 'ext.pill.paused', vars: { minutes } };
    case 'blocked':
      return { key: lock === 'unsupported' ? 'ext.pill.unsupported' : 'ext.pill.blocked' };
    case 'ready':
      return { key: 'ext.pill.ready' };
  }
}

// The states the popup draws: the four views, with the ones that need their own words told apart.
export type TPopupState =
  'ready' | 'starting' | 'awake' | 'open' | 'paused' | 'hidden' | 'blocked' | 'unsupported' | 'finished';

// Past this the end time would no longer be read as today's, so the popup goes back to ready.
const FINISHED_MS = 12 * 3_600_000;

export function popupState(
  state: { view: TExtView; lock: TLockState; session: ISession | null } | null,
  now: number,
): TPopupState {
  if (!state) return 'ready';
  const { view, lock, session } = state;
  if (view === 'blocked') return lock === 'unsupported' ? 'unsupported' : 'blocked';
  if (view === 'paused') return hiddenPause(session) ? 'hidden' : 'paused';
  if (view === 'awake') return session?.endsAt === null ? 'open' : 'awake';
  if (lock === 'requesting') return 'starting';
  const done = session?.status === 'completed' && session.endedAt !== null && now - session.endedAt < FINISHED_MS;
  return done ? 'finished' : 'ready';
}
