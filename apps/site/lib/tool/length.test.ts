import { describe, expect, it } from 'vitest';
import { clockText, type TClockDial } from '@/lib/clock-format';
import { readLength } from './length';
import { TOOL_LANGS, type TToolLang } from './strings';

// Saturday, 26 September 2026, 11:26 AM.
const NOW = new Date(2026, 8, 26, 11, 26).getTime();
const at = (h: number, m = 0, day = 0) => new Date(2026, 8, 26 + day, h, m).getTime();

const until = (ms: number) => ({ ok: true, totalSec: Math.round((ms - NOW) / 1000), untilAt: ms });
const lasts = (min: number) => ({ ok: true, totalSec: min * 60, untilAt: null });
const fails = (reason: string) => ({ ok: false, reason });

describe('reading an end time', () => {
  it.each([
    ['11:30', at(11, 30)],
    ['11:30 pm', at(23, 30)],
    ['11:30 P.M.', at(23, 30)],
    ['until 5pm', at(17)],
    ['Until 5:15 PM', at(17, 15)],
    ['till 5p', at(17)],
    ['until 5', at(17)],
    ['17:45', at(17, 45)],
    ['5.30 pm', at(17, 30)],
    ['5 o’clock', at(17)],
    ['noon', at(12)],
    ['until midnight', at(0, 0, 1)],
    ['12:30 am', at(0, 30, 1)],
  ])('%s', (text, end) => {
    expect(readLength(text, NOW, 'en')).toEqual(until(end));
  });

  it('takes a time that has passed for tomorrow', () => {
    expect(readLength('7 am', NOW, 'en')).toEqual({ ok: true, totalSec: 70_440, untilAt: at(7, 0, 1) });
    expect(readLength('11:26 am', NOW, 'en')).toEqual(until(at(11, 26, 1)));
    expect(readLength('noon', at(12), 'en')).toEqual({ ok: true, totalSec: 86_400, untilAt: at(12, 0, 1) });
  });

  it('takes the next 7:00 on a 12-hour clock and 7 AM on a 24-hour one', () => {
    expect(readLength('7:00', NOW, 'en')).toEqual(until(at(19)));
    expect(readLength('07:00', NOW, 'en')).toEqual(until(at(7, 0, 1)));
    expect(readLength('7:00', NOW, 'en', 24)).toEqual(until(at(7, 0, 1)));
    expect(readLength('7:00', NOW, 'de')).toEqual(until(at(7, 0, 1)));
    expect(readLength('7:00', NOW, 'de', 12)).toEqual(until(at(19)));
  });

  it('counts the seconds of a minute that has begun, and never less than a minute', () => {
    const late = NOW + 40_000;
    expect(readLength('11:30', late, 'en')).toEqual({ ok: true, totalSec: 200, untilAt: at(11, 30) });
    expect(readLength('11:27', late, 'en')).toEqual({ ok: true, totalSec: 60, untilAt: at(11, 27) });
  });
});

describe('reading a length', () => {
  it.each([
    ['1 h 25', 85],
    ['1h25m', 85],
    ['1 hour and 25 minutes', 85],
    ['85', 85],
    ['90 min', 90],
    ['for 90 min.', 90],
    ['until 90 min', 90],
    ['1.5 h', 90],
    ['2 hours', 120],
    ['1 minute', 1],
    ['3 days', 4320],
    ['1 d 2 h 3 min', 1563],
    ['7 days', 10_080],
    ['10080', 10_080],
  ])('%s', (text, min) => {
    expect(readLength(text, NOW, 'en')).toEqual(lasts(min));
  });
});

describe('what cannot be read', () => {
  it.each([
    ['', 'unread'],
    ['   ', 'unread'],
    ['until', 'unread'],
    ['half past', 'unread'],
    ['-5', 'unread'],
    ['1,5', 'unread'],
    ['2 d 3', 'unread'],
    ['30 sec', 'unread'],
    ['25:00', 'time'],
    ['11:75', 'time'],
    ['13 am', 'time'],
    ['until 85', 'time'],
    ['0', 'short'],
    ['0.5 min', 'short'],
    ['8 days', 'long'],
    ['7 days 1 min', 'long'],
    ['10081', 'long'],
    ['99999999999999999999', 'long'],
  ])('%s', (text, reason) => {
    expect(readLength(text, NOW, 'en')).toEqual(fails(reason));
  });
});

describe('the words of each language', () => {
  const lengths: [TToolLang, string, number][] = [
    ['de', '1 Std. 25 Min.', 85],
    ['de', '1 Stunde und 25 Minuten', 85],
    ['de', '1,5 Stunden', 90],
    ['de', '3 Tage', 4320],
    ['de', 'für 90 Minuten', 90],
    ['es', '1 hora', 60],
    ['es', '1 hora y 25 minutos', 85],
    ['es', '3 días', 4320],
    ['fr', '1 h 25', 85],
    ['fr', '1 heure et 25 minutes', 85],
    ['fr', '3 jours', 4320],
    ['pt-br', '1 hora e 25 minutos', 85],
    ['pt-br', '1 dia', 1440],
    ['hi', '1 घंटा 25 मिनट', 85],
    ['hi', '२ घंटे', 120],
    ['hi', '3 दिन', 4320],
    ['hi', '90 मिनट के लिए', 90],
    ['hi', '3 घंटे तक', 180],
    ['ja', '1時間25分', 85],
    ['ja', '９０分', 90],
    ['ja', '3日間', 4320],
    ['zh', '1 小时 25 分钟', 85],
    ['zh', '1个小时', 60],
    ['zh', '3天', 4320],
  ];
  it.each(lengths)('%s: %s', (lang, text, min) => {
    expect(readLength(text, NOW, lang)).toEqual(lasts(min));
  });

  const times: [TToolLang, string, number][] = [
    ['de', 'bis Mittag', at(12)],
    ['de', 'Mitternacht', at(0, 0, 1)],
    ['de', 'bis 24:00', at(0, 0, 1)],
    ['de', 'bis 17 Uhr', at(17)],
    ['de', '17 Uhr 30', at(17, 30)],
    ['de', '8 Uhr abends', at(20)],
    ['es', 'hasta el mediodía', at(12)],
    ['es', 'medianoche', at(0, 0, 1)],
    ['es', 'hasta las 5 de la tarde', at(17)],
    ['es', '7 de la mañana', at(7, 0, 1)],
    ['fr', 'jusqu’à midi', at(12)],
    ['fr', "jusqu'à minuit", at(0, 0, 1)],
    ['fr', 'jusqu’à 17 h', at(17)],
    ['fr', 'jusqu’à 17h30', at(17, 30)],
    ['pt-br', 'até meio-dia', at(12)],
    ['pt-br', 'até a meia-noite', at(0, 0, 1)],
    ['pt-br', 'até às 17h', at(17)],
    ['hi', 'दोपहर', at(12)],
    ['hi', 'आधी रात तक', at(0, 0, 1)],
    ['hi', 'शाम 5 बजे तक', at(17)],
    ['hi', 'रात 2 बजे', at(2, 0, 1)],
    ['ja', '正午まで', at(12)],
    ['ja', '真夜中', at(0, 0, 1)],
    ['ja', '午後5時まで', at(17)],
    ['ja', '17時30分', at(17, 30)],
    ['ja', '１７：３０', at(17, 30)],
    ['zh', '到中午', at(12)],
    ['zh', '午夜', at(0, 0, 1)],
    ['zh', '直到下午5点', at(17)],
    ['zh', '17点30分', at(17, 30)],
  ];
  it.each(times)('%s: %s', (lang, text, end) => {
    expect(readLength(text, NOW, lang)).toEqual(until(end));
  });

  it('understands English everywhere', () => {
    for (const lang of TOOL_LANGS) {
      expect(readLength('until 5pm', NOW, lang)).toEqual(until(at(17)));
      expect(readLength('90 min', NOW, lang)).toEqual(lasts(90));
      expect(readLength('noon', NOW, lang)).toEqual(until(at(12)));
    }
  });
});

describe('the tool’s own wording', () => {
  const PHRASE: Record<TToolLang, (time: string) => string> = {
    en: (time) => `until ${time}`,
    de: (time) => `bis ${time}`,
    es: (time) => `hasta las ${time}`,
    fr: (time) => `jusqu’à ${time}`,
    'pt-br': (time) => `até ${time}`,
    hi: (time) => `${time} तक`,
    ja: (time) => `${time}まで`,
    zh: (time) => `到 ${time}`,
  };

  it('reads back every end time it writes, on both dials', () => {
    const dials: TClockDial[] = [12, 24];
    for (const lang of TOOL_LANGS) {
      for (const dial of dials) {
        for (let h = 0; h < 24; h += 1) {
          const text = PHRASE[lang](clockText(h, 5, lang, dial));
          const r = readLength(text, NOW, lang, dial);
          expect(r, `${lang} ${String(dial)}: ${text}`).toEqual(until(at(h, 5, h < 12 && h * 60 + 5 <= 686 ? 1 : 0)));
        }
      }
    }
  });
});
