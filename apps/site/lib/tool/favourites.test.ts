import { describe, expect, it } from 'vitest';
import { facesIn, FACE_COUNT, searchFaces, surpriseFace } from './collections';
import { getFavourites, parseFavourites, toggleFavourite } from './favourites';

describe('favourites', () => {
  it('reads only faces that exist, each once', () => {
    expect(parseFavourites({ v: 1, faces: ['moon', 'led', 'moon', 3, 'flip'] })).toEqual(['moon', 'flip']);
    expect(parseFavourites(null)).toEqual([]);
  });

  it('adds and removes a face and keeps it on the device', () => {
    toggleFavourite('moon');
    toggleFavourite('ring');
    expect(getFavourites()).toEqual(['moon', 'ring']);
    expect(JSON.parse(localStorage.getItem('at.v1.favourites') ?? 'null')).toEqual({ v: 1, faces: ['moon', 'ring'] });
    toggleFavourite('moon');
    expect(getFavourites()).toEqual(['ring']);
  });
});

describe('groups', () => {
  it('keeps the counts the chips show', () => {
    const counts = (['featured', 'motion', 'digital', 'analog', 'ambient', 'all'] as const).map(
      (group) => facesIn(group, []).length,
    );
    expect(counts).toEqual([18, 35, 33, 17, 25, FACE_COUNT]);
    expect(facesIn('favourites', ['moon'])).toEqual(['moon']);
  });
});

describe('search', () => {
  const words = (id: string) =>
    id === 'moon' ? 'Phase de lune décroît' : id === 'flip' ? 'Two split-flap cards' : 'x';

  it('looks at names and descriptions, whatever the accents and the case', () => {
    expect(searchFaces('DECROIT lune', words)).toEqual(['moon']);
    expect(searchFaces('flap', words)).toEqual(['flip']);
    expect(searchFaces('   ', words)).toEqual([]);
  });
});

describe('surprise', () => {
  it('never picks one of the last ten', () => {
    const last = ['ring', 'bold', 'horizon', 'tide', 'flip', 'rolling', 'analog', 'luxe', 'rings', 'words'] as const;
    for (let i = 0; i < 65; i += 1) expect(last).not.toContain(surpriseFace(last, () => i / 65));
    expect(surpriseFace(last, () => 0)).toBe('nixie');
  });
});
