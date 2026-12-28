import { createLocalStore, isRecord, useLocalStore } from '@/lib/tool/store';

// Kept on this device only: when it was first seen, how many real sessions ran and when the first one ended.
export interface IJourney {
  firstSeen: number;
  sessions: number;
  firstDoneAt: number | null;
}

const JOURNEY_KEY = 'at.v1.journey';
const EMPTY: IJourney = { firstSeen: 0, sessions: 0, firstDoneAt: null };

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

function parse(raw: unknown): IJourney {
  if (!isRecord(raw)) return { ...EMPTY };
  return {
    firstSeen: num(raw.firstSeen, 0),
    sessions: Math.max(0, Math.round(num(raw.sessions, 0))),
    firstDoneAt: typeof raw.firstDoneAt === 'number' ? raw.firstDoneAt : null,
  };
}

const journeyStore = createLocalStore<IJourney>(JOURNEY_KEY, parse, (j) => ({ v: 1, ...j }));

export function useJourney(): IJourney {
  return useLocalStore(journeyStore, EMPTY);
}

export function markSeen(now = Date.now()) {
  if (journeyStore.get().firstSeen === 0) journeyStore.set((j) => ({ ...j, firstSeen: now }));
}

export function countSession() {
  journeyStore.set((j) => ({ ...j, sessions: j.sessions + 1 }));
}

// True only the first time a session reaches Time's up on this device.
export function firstDone(now = Date.now()): boolean {
  if (journeyStore.get().firstDoneAt !== null) return false;
  journeyStore.set((j) => ({ ...j, firstDoneAt: now }));
  return true;
}
