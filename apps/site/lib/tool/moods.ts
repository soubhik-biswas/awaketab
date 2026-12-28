import { isFaceId, type TFaceId } from '@/components/face';
import { VIBES, type TVibe } from '@/lib/tool/settings';
import { LAYERS, SILENCE, type TMix } from '@/lib/tool/sound-mix';
import { SCENES, type TScene } from '@/lib/tool/sound-scenes';
import { createLocalStore, isRecord, uid, useLocalStore } from '@/lib/tool/store';

// A face, the light on the wall and what plays with them. No sound is null.
export interface ILook {
  face: TFaceId;
  vibe: TVibe;
  sound: TMix | null;
}

export type TMoodPart = keyof ILook;

export interface IMood extends ILook {
  id: string;
  // Only a mood the person saved has a name of its own; the eight that come with the timer are translated.
  name: string | null;
}

interface IMoods {
  own: readonly IMood[];
  // The mood chosen last, so a part changed since then can be put back.
  last: string | null;
}

const MOODS_KEY = 'at.v1.moods';
const MAX_MOODS = 20;
export const MAX_MOOD_NAME = 40;

const mixOf = (scene: TScene): TMix | null => SCENES.find(([id]) => id === scene)?.[1] ?? null;

const ready = (id: string, face: TFaceId, vibe: TVibe, scene: TScene | null): IMood => ({
  id,
  name: null,
  face,
  vibe,
  sound: scene ? mixOf(scene) : null,
});

export const READY_MOODS: readonly IMood[] = [
  ready('rain', 'moon', 'rain', 'rainy'),
  ready('late', 'eclipse', 'sunset', 'keys'),
  ready('quiet', 'constellation', 'night', 'night'),
  ready('clear', 'bold', 'calm', null),
  ready('deep', 'ring', 'calm', 'focus'),
  ready('train', 'board', 'night', 'train'),
  ready('lake', 'aurora', 'aurora', 'ocean'),
  ready('fire', 'nixie', 'lava', 'fire'),
];

const sameSound = (a: TMix | null, b: TMix | null): boolean =>
  a === b || (a !== null && b !== null && LAYERS.every((k) => a[k] === b[k]));

const PARTS: readonly TMoodPart[] = ['face', 'vibe', 'sound'];

export const changedParts = (mood: ILook, now: ILook): TMoodPart[] =>
  PARTS.filter((part) => (part === 'sound' ? !sameSound(mood.sound, now.sound) : mood[part] !== now[part]));

interface IChosenMood {
  mood: IMood;
  changed: TMoodPart[];
}

// The mood that is on: one that matches in every part, or the one chosen last while some part of it is still there.
export function chosenMood({ own, last }: IMoods, now: ILook): IChosenMood | null {
  const all = [...READY_MOODS, ...own];
  const picked = all.find((m) => m.id === last);
  const match =
    picked && changedParts(picked, now).length === 0 ? picked : all.find((m) => changedParts(m, now).length === 0);
  if (match) return { mood: match, changed: [] };
  if (!picked) return null;
  const changed = changedParts(picked, now);
  return changed.length < PARTS.length ? { mood: picked, changed } : null;
}

function parseSound(raw: unknown): TMix | null {
  if (!isRecord(raw)) return null;
  const mix = { ...SILENCE };
  for (const k of LAYERS) {
    const v = raw[k];
    if (typeof v === 'number' && v > 0 && v <= 100) mix[k] = Math.round(v / 5) * 5;
  }
  return LAYERS.some((k) => mix[k] > 0) ? mix : null;
}

function parseMood(raw: unknown): IMood | null {
  if (!isRecord(raw) || typeof raw.id !== 'string' || typeof raw.name !== 'string' || !isFaceId(raw.face)) return null;
  const vibe = VIBES.find((v) => v === raw.vibe);
  const name = raw.name.trim().slice(0, MAX_MOOD_NAME);
  if (!vibe || !name || READY_MOODS.some((m) => m.id === raw.id)) return null;
  return { id: raw.id, name, face: raw.face, vibe, sound: parseSound(raw.sound) };
}

export function parseMoods(raw: unknown): IMoods {
  if (!isRecord(raw)) return { own: [], last: null };
  const own: IMood[] = [];
  for (const item of Array.isArray(raw.items) ? raw.items : []) {
    const mood = parseMood(item);
    if (mood && !own.some((m) => m.id === mood.id)) own.push(mood);
  }
  return { own: own.slice(-MAX_MOODS), last: typeof raw.last === 'string' ? raw.last : null };
}

const storedSound = (mix: TMix | null) =>
  mix && Object.fromEntries(LAYERS.filter((k) => mix[k] > 0).map((k) => [k, mix[k]]));

export const storeMoods = ({ own, last }: IMoods): unknown => ({
  v: 1,
  last,
  items: own.map((m) => ({ ...m, sound: storedSound(m.sound) })),
});

const store = createLocalStore<IMoods>(MOODS_KEY, parseMoods, storeMoods);

const NONE: IMoods = { own: [], last: null };

export function useMoods(): IMoods {
  return useLocalStore(store, NONE);
}

export function markMood(id: string) {
  store.set((moods) => ({ ...moods, last: id }));
}

export function saveMood(name: string, look: ILook): IMood {
  const mood: IMood = { id: uid(), name: name.trim().slice(0, MAX_MOOD_NAME), ...look };
  store.set(({ own }) => ({ own: [...own, mood].slice(-MAX_MOODS), last: mood.id }));
  return mood;
}

// Gives the place it had, so an Undo can put it back there.
export function deleteMood(id: string): number {
  const at = store.get().own.findIndex((m) => m.id === id);
  store.set(({ own, last }) => ({ own: own.filter((m) => m.id !== id), last: last === id ? null : last }));
  return at;
}

export function restoreMood(mood: IMood, at: number) {
  store.set((moods) => ({ ...moods, own: [...moods.own.slice(0, at), mood, ...moods.own.slice(at)] }));
}
