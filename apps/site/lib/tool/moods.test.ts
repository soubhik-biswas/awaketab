import { describe, expect, it } from 'vitest';
import {
  changedParts,
  chosenMood,
  deleteMood,
  parseMoods,
  READY_MOODS,
  restoreMood,
  saveMood,
  storeMoods,
  type ILook,
  type IMood,
} from './moods';
import { SILENCE } from './sound-mix';

const KEY = 'at.v1.moods';
const rain = READY_MOODS[0] as IMood;
const look = (over: Partial<ILook> = {}): ILook => ({ face: rain.face, vibe: rain.vibe, sound: rain.sound, ...over });
const stored = () => parseMoods(JSON.parse(localStorage.getItem(KEY) ?? 'null'));

describe('ready moods', () => {
  it('has eight different ones and only Clear and silent has no sound', () => {
    expect(new Set(READY_MOODS.map((m) => m.id)).size).toBe(8);
    expect(READY_MOODS.filter((m) => m.sound === null).map((m) => m.id)).toEqual(['clear']);
  });
});

describe('the mood that is on', () => {
  it('finds a mood that matches in every part, chosen or not', () => {
    expect(chosenMood({ own: [], last: null }, look())).toEqual({ mood: rain, changed: [] });
    expect(chosenMood({ own: [], last: 'late' }, look())?.mood.id).toBe('rain');
  });

  it('keeps the last mood while a part of it is left and names what changed', () => {
    const chosen = chosenMood({ own: [], last: 'rain' }, look({ face: 'flip' }));
    expect(chosen?.mood.id).toBe('rain');
    expect(chosen?.changed).toEqual(['face']);
    expect(chosenMood({ own: [], last: 'rain' }, { face: 'flip', vibe: 'lava', sound: null })).toBeNull();
  });

  it('has none on a first visit', () => {
    expect(chosenMood({ own: [], last: null }, { face: 'ring', vibe: 'calm', sound: null })).toBeNull();
  });

  it('compares a sound by its levels', () => {
    expect(changedParts(rain, look({ sound: { ...(rain.sound ?? SILENCE) } }))).toEqual([]);
    expect(changedParts(rain, look({ sound: { ...(rain.sound ?? SILENCE), rain: 10 } }))).toEqual(['sound']);
    expect(changedParts(rain, look({ sound: null }))).toEqual(['sound']);
  });
});

describe('own moods', () => {
  it('reads back what it wrote', () => {
    const own: IMood[] = [
      { id: 'a', name: 'Desk', face: 'flip', vibe: 'night', sound: { ...SILENCE, rain: 40 } },
      { id: 'b', name: 'Bare', face: 'bold', vibe: 'calm', sound: null },
    ];
    expect(parseMoods(JSON.parse(JSON.stringify(storeMoods({ own, last: 'a' }))))).toEqual({ own, last: 'a' });
  });

  it('drops what it cannot read', () => {
    const good = { id: 'a', name: ' Desk ', face: 'flip', vibe: 'night', sound: { rain: 'loud', wind: 40 } };
    const { own } = parseMoods({
      v: 1,
      items: [
        good,
        good,
        { ...good, id: 'c', face: 'nope' },
        { ...good, id: 'd', vibe: 'fog' },
        { ...good, id: 'rain' },
      ],
    });
    expect(own).toEqual([{ id: 'a', name: 'Desk', face: 'flip', vibe: 'night', sound: { ...SILENCE, wind: 40 } }]);
    expect(parseMoods('broken')).toEqual({ own: [], last: null });
  });

  it('saves, deletes and puts back in the same place', () => {
    const first = saveMood('First', look());
    const second = saveMood('Second', look({ face: 'flip' }));
    expect(stored().last).toBe(second.id);
    const at = deleteMood(first.id);
    expect(stored().own.map((m) => m.name)).toEqual(['Second']);
    restoreMood(first, at);
    expect(stored().own.map((m) => m.name)).toEqual(['First', 'Second']);
    deleteMood(first.id);
    deleteMood(second.id);
    expect(stored()).toEqual({ own: [], last: null });
  });
});
