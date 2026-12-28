import { FACE_COLLECTIONS, FACE_IDS, toFaceId, type TFaceCollection, type TFaceId } from '@/components/face';

export type TFilter = TFaceCollection | 'favourites';
export type TGlanceFace = TFaceId;

export const FILTERS: readonly TFilter[] = ['favourites', 'featured', 'motion', 'digital', 'analog', 'ambient', 'all'];

export const FACE_COUNT = FACE_IDS.length;

// The groups of the wall that shows every face: each face is in exactly one of them.
export const KINDS = ['digital', 'analog', 'ambient'] as const;

export const HANDS: readonly TFaceId[] = ['analog', 'dive', 'pilot', 'luxe', 'chrono', 'stopwatch'];

// A group in gallery order, or the favourites in the order they were chosen.
export function facesIn(filter: TFilter, favourites: readonly TFaceId[]): readonly TFaceId[] {
  if (filter === 'favourites') return favourites;
  const group = FACE_COLLECTIONS[filter];
  return FACE_IDS.filter((id) => group.includes(id));
}

const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/gu, '')
    .toLowerCase();

// Faces whose name or description holds every word that was typed.
export function searchFaces(query: string, words: (id: TFaceId) => string): TFaceId[] {
  const terms = plain(query).split(/\s+/u).filter(Boolean);
  if (!terms.length) return [];
  return FACE_IDS.filter((id) => {
    const text = plain(`${words(id)} ${id}`);
    return terms.every((term) => text.includes(term));
  });
}

const LAST = 10;

// Any face that is not one of the last ten, the one on the timer included.
export function surpriseFace(last: readonly TFaceId[], random: () => number = Math.random): TFaceId {
  const recent = last.slice(-LAST);
  const pool = FACE_IDS.filter((id) => !recent.includes(id));
  return pool[Math.floor(random() * pool.length)] ?? 'ring';
}

// Any stored id comes back as a face that exists: the retired LED, Pulse and Terminal move to their closest face.
export const glanceFace = (v: unknown): TFaceId => toFaceId(v);
