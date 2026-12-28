import { createLocalStore, isRecord, useLocalStore } from '@/lib/tool/store';
import { dayStart } from '@/lib/tool/clock';
import type { IHistoryItem } from '@/lib/tool/history';

const REMINDER_KEY = 'at.v1.reminder';
const SESSIONS = 10;
const DAYS = 14;

interface IReminder {
  // The end time of the one session whose finished screen shows it; every later one stays quiet.
  shownFor: number | null;
  off: boolean;
}

const EMPTY: IReminder = { shownFor: null, off: false };

function parse(raw: unknown): IReminder {
  if (!isRecord(raw)) return { ...EMPTY };
  return { shownFor: typeof raw.shownFor === 'number' ? raw.shownFor : null, off: raw.off === true };
}

const store = createLocalStore<IReminder>(REMINDER_KEY, parse, (r) => ({ v: 1, ...r }));

export function useReminder(): IReminder {
  return useLocalStore(store, EMPTY);
}

export function reminderShown(endedAt: number): void {
  if (store.get().shownFor === null) store.set((r) => ({ ...r, shownFor: endedAt }));
}

export function setReminderOff(off: boolean): void {
  if (store.get().off !== off) store.set((r) => ({ ...r, off }));
}

// Ten finished sessions, spread over fourteen different days.
export function usedEnough(history: readonly IHistoryItem[]): boolean {
  const done = history.filter((h) => h.reason === 'completed');
  return done.length >= SESSIONS && new Set(done.map((h) => dayStart(h.startedAt))).size >= DAYS;
}
