import { isFaceId, type TFaceId } from '@/components/face';
import { createLocalStore, isRecord, useLocalStore } from '@/lib/tool/store';

const FAVOURITES_KEY = 'at.v1.favourites';

export function parseFavourites(raw: unknown): readonly TFaceId[] {
  if (!isRecord(raw) || !Array.isArray(raw.faces)) return [];
  return [...new Set(raw.faces.filter(isFaceId))];
}

const store = createLocalStore<readonly TFaceId[]>(FAVOURITES_KEY, parseFavourites, (faces) => ({ v: 1, faces }));

const NONE: readonly TFaceId[] = [];

export function useFavourites(): readonly TFaceId[] {
  return useLocalStore(store, NONE);
}

export const getFavourites = (): readonly TFaceId[] => store.get();

export function toggleFavourite(face: TFaceId) {
  store.set((faces) => (faces.includes(face) ? faces.filter((f) => f !== face) : [...faces, face]));
}
