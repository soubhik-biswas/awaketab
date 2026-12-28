import { localeDial, type TClockDial } from '@/lib/clock-format';
import type { TToolLang } from '@/lib/tool/strings';

const MAX_MIN = 10_080;

export type TLengthError = 'unread' | 'time' | 'short' | 'long';
type TReading = { ok: true; totalSec: number; untilAt: number | null } | { ok: false; reason: TLengthError };
type TDayPart = 'am' | 'pm' | 'night';

interface IWords {
  // Before and after the time or the length: "until 5pm", "5時まで", "90 min", "90 मिनट के लिए".
  until: string[];
  untilAfter: string[];
  for: string[];
  forAfter: string[];
  noon: string[];
  midnight: string[];
  day: string[];
  hour: string[];
  minute: string[];
  and: string[];
  am: string[];
  pm: string[];
  // Evening up to midnight, then the small hours: रात 11 is 11 PM and रात 2 is 2 AM.
  night: string[];
  oclock: string[];
  // Hour words that mean a time after "until": "jusqu’à 17 h".
  clockHour: string[];
}

const ENGLISH: IWords = {
  until: ['until', 'till', 'til', 'to', 'by', 'at'],
  untilAfter: [],
  for: ['for', 'in'],
  forAfter: [],
  noon: ['noon', '12 noon', 'midday'],
  midnight: ['midnight', '12 midnight'],
  day: ['d', 'day', 'days'],
  hour: ['h', 'hr', 'hrs', 'hour', 'hours'],
  minute: ['m', 'min', 'mins', 'minute', 'minutes'],
  and: ['and'],
  am: ['am', 'a m', 'a'],
  pm: ['pm', 'p m', 'p'],
  night: [],
  oclock: ['oclock'],
  clockHour: [],
};

// English is understood in every language; these are added to it.
const LOCAL: Record<TToolLang, Partial<IWords>> = {
  en: {},
  de: {
    until: ['bis', 'bis um', 'um'],
    for: ['für'],
    noon: ['mittag', 'mittags'],
    midnight: ['mitternacht'],
    day: ['t', 'tag', 'tage', 'tagen'],
    hour: ['std', 'stunde', 'stunden'],
    minute: ['minuten'],
    and: ['und'],
    am: ['morgens', 'früh', 'vormittags'],
    pm: ['mittags', 'nachmittags', 'abends'],
    night: ['nachts'],
    oclock: ['uhr'],
    clockHour: ['h'],
  },
  es: {
    until: ['hasta', 'hasta el', 'hasta la', 'hasta las', 'a la', 'a las'],
    for: ['por', 'durante', 'en'],
    noon: ['mediodía'],
    midnight: ['medianoche'],
    day: ['día', 'días'],
    hour: ['hora', 'horas'],
    minute: ['minuto', 'minutos'],
    and: ['y'],
    am: ['de la mañana', 'de la madrugada'],
    pm: ['de la tarde'],
    night: ['de la noche'],
    clockHour: ['h'],
  },
  fr: {
    until: ['jusque', 'jusqu’à', 'jusqu’au', 'à'],
    for: ['pendant', 'pour', 'dans'],
    noon: ['midi'],
    midnight: ['minuit'],
    day: ['j', 'jour', 'jours'],
    hour: ['heure', 'heures'],
    minute: ['mn'],
    and: ['et'],
    am: ['du matin'],
    pm: ['de l’après-midi', 'du soir'],
    clockHour: ['h', 'heure', 'heures'],
  },
  'pt-br': {
    until: ['até', 'até o', 'até a', 'até as', 'às', 'à'],
    for: ['por', 'durante', 'em'],
    noon: ['meio-dia'],
    midnight: ['meia-noite'],
    day: ['dia', 'dias'],
    hour: ['hora', 'horas'],
    minute: ['minuto', 'minutos'],
    and: ['e'],
    am: ['da manhã', 'da madrugada'],
    pm: ['da tarde'],
    night: ['da noite'],
    clockHour: ['h'],
  },
  hi: {
    untilAfter: ['तक'],
    forAfter: ['के लिए'],
    noon: ['दोपहर', 'मध्याह्न'],
    midnight: ['आधी रात', 'मध्यरात्रि'],
    day: ['दिन', 'दिनों'],
    hour: ['घंटा', 'घंटे', 'घंटों', 'घण्टा', 'घण्टे'],
    minute: ['मि', 'मिनट', 'मिनटों'],
    and: ['और'],
    am: ['सुबह'],
    pm: ['दोपहर', 'शाम'],
    night: ['रात'],
    oclock: ['बजे'],
  },
  ja: {
    untilAfter: ['まで'],
    noon: ['正午', '昼', 'お昼'],
    midnight: ['真夜中', '深夜', '夜中'],
    day: ['日', '日間'],
    hour: ['時間'],
    minute: ['分', '分間'],
    am: ['午前', '朝'],
    pm: ['午後', '昼', 'お昼', '夕方'],
    night: ['夜', '深夜', '夜中'],
    oclock: ['時'],
  },
  zh: {
    until: ['到', '至', '直到'],
    noon: ['中午', '正午'],
    midnight: ['午夜', '半夜', '零点'],
    day: ['天', '日'],
    hour: ['小时', '个小时', '小時', '個小時'],
    minute: ['分', '分钟', '分鐘'],
    and: ['零'],
    am: ['上午', '早上', '凌晨'],
    pm: ['下午', '中午', '傍晚'],
    night: ['晚上', '夜里', '半夜'],
    oclock: ['点', '点钟', '點', '時', '时'],
  },
};

// One spelling for every way of typing the same thing: full-width and Devanagari digits, accents, capitals, dots.
function plain(text: string): string {
  return text
    .normalize('NFKC')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x0966))
    .replace(/['’‘`]/g, '')
    .replace(/([a-z])-(?=[a-z])/g, '$1 ')
    .replace(/([^\d])\.|\.(?!\d)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

interface IReader {
  until: RegExp;
  untilAfter: RegExp;
  for: RegExp;
  forAfter: RegExp;
  noon: RegExp;
  midnight: RegExp;
  parts: { part: TDayPart; before: RegExp; after: RegExp }[];
  colon: RegExp;
  dot: RegExp;
  oclock: RegExp;
  hour: RegExp;
  bare: RegExp;
  length: RegExp;
}

function buildReader(lang: TToolLang): IReader {
  const local = LOCAL[lang];
  const list = (key: keyof IWords): string[] =>
    [...ENGLISH[key], ...(local[key] ?? [])].map(plain).sort((a, b) => b.length - a.length);
  const any = (words: string[]): string => (words.length ? `(?:${words.join('|')})` : '(?!)');
  const re = (source: string) => new RegExp(source);
  const before = (words: string[]) => re(`^${any(words)}(?![a-z])\\s*`);
  const after = (words: string[]) => re(`\\s*${any(words)}$`);
  const part = (key: TDayPart) => ({
    part: key,
    // Only Japanese, Chinese and Hindi put the part of the day first.
    before: before(list(key).filter((w) => !/^[a-z]/.test(w))),
    after: after(list(key)),
  });

  const n = '(\\d+(?:[.,]\\d+)?)';
  const join = `\\s*(?:(?:,|${any(list('and'))})\\s*)?`;
  const oclock = any(list('oclock'));
  return {
    until: before(list('until')),
    untilAfter: after(list('untilAfter')),
    for: before(list('for')),
    forAfter: after(list('forAfter')),
    noon: re(`^${any(list('noon'))}$`),
    midnight: re(`^${any(list('midnight'))}$`),
    parts: [part('night'), part('am'), part('pm')],
    colon: re(`^(\\d{1,2}):(\\d{2})(?:\\s*(?:h|${oclock}))?$`),
    dot: re(`^(\\d{1,2})\\.(\\d{2})(?:\\s*${oclock})?$`),
    oclock: re(`^(\\d{1,2})\\s*${oclock}(?:\\s*(\\d{1,2})\\s*分?)?$`),
    hour: re(`^(\\d{1,2})\\s*${any(list('clockHour'))}(?:\\s*(\\d{2}))?$`),
    bare: re('^(\\d{1,2})$'),
    length: re(
      `^(?:${n}\\s*${any(list('day'))}${join})?(?:${n}\\s*${any(list('hour'))}${join})?(?:${n}\\s*(${any(list('minute'))})?)?$`,
    ),
  };
}

const readers = new Map<TToolLang, IReader>();

function readerFor(lang: TToolLang): IReader {
  let r = readers.get(lang);
  if (!r) {
    r = buildReader(lang);
    readers.set(lang, r);
  }
  return r;
}

// The minutes of the day the text can mean, 'time' for a clock time that does not exist, null when it is no clock time.
function readClock(body: string, until: boolean, r: IReader, dial: TClockDial): number[] | 'time' | null {
  if (r.noon.test(body)) return [720];
  if (r.midnight.test(body)) return [0];

  let part: TDayPart | null = null;
  let rest = body;
  for (const p of r.parts) {
    const cut = body.replace(p.before, '').replace(p.after, '').trim();
    if (cut !== body) {
      part = p.part;
      rest = cut;
      break;
    }
  }

  const m =
    r.colon.exec(rest) ??
    r.dot.exec(rest) ??
    r.oclock.exec(rest) ??
    (until || part ? (r.hour.exec(rest) ?? r.bare.exec(rest)) : null);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  if (min > 59) return 'time';
  if (h === 24 && min === 0 && !part) return [0];
  if (h > 23 || (h > 12 && part === 'am')) return 'time';
  if (h > 12) return [h * 60 + min];

  const half = (h % 12) * 60 + min;
  if (part === 'am' || (part === 'night' && half < 240)) return [half];
  if (part) return [half + 720];
  // "7:00" means 7 AM on a 24-hour clock. On a 12-hour one it is whichever 7:00 comes first.
  if (h === 0 || dial === 24 || rest.startsWith('0')) return [h * 60 + min];
  return [half, half + 720];
}

// The next time the clock shows it: later today, or tomorrow once it has passed.
function nextAt(minuteOfDay: number, now: number): number {
  const d = new Date(now);
  d.setHours(Math.floor(minuteOfDay / 60), minuteOfDay % 60, 0, 0);
  if (d.getTime() <= now) d.setDate(d.getDate() + 1);
  return d.getTime();
}

function readMinutes(body: string, r: IReader): number | null {
  const m = r.length.exec(body);
  if (!m) return null;
  const [, days, hours, minutes, unit] = m;
  if (days === undefined && hours === undefined && minutes === undefined) return null;
  // A number without a unit is whole minutes, alone or after the hours.
  if (minutes !== undefined && unit === undefined) {
    if (/[.,]/.test(minutes) || (days !== undefined && hours === undefined)) return null;
  }
  const num = (v: string | undefined) => Number((v ?? '0').replace(',', '.'));
  return num(days) * 1440 + num(hours) * 60 + num(minutes);
}

const fail = (reason: TLengthError): TReading => ({ ok: false, reason });

// Reads what a person types for an end time ("11:30 pm", "until 5pm", "noon") or a length ("1 h 25", "85", "3 days"),
// in the tool's language and in English.
export function readLength(text: string, now: number, lang: TToolLang, dial: TClockDial = localeDial(lang)): TReading {
  const r = readerFor(lang);
  let body = plain(text);
  const cut = (re: RegExp): boolean => {
    const next = body.replace(re, '').trim();
    const found = next !== body;
    body = next;
    return found;
  };
  const untilBefore = cut(r.until);
  if (!untilBefore) cut(r.for);
  const untilAfter = cut(r.untilAfter);
  if (!untilAfter) cut(r.forAfter);
  if (!body) return fail('unread');

  const clock = readClock(body, untilBefore || untilAfter, r, dial);
  if (clock === 'time') return fail('time');
  if (clock) {
    const untilAt = Math.min(...clock.map((m) => nextAt(m, now)));
    return { ok: true, totalSec: Math.max(60, Math.round((untilAt - now) / 1000)), untilAt };
  }

  const minutes = readMinutes(body, r);
  if (minutes === null) return fail('unread');
  if (minutes < 1) return fail('short');
  if (minutes > MAX_MIN) return fail('long');
  return { ok: true, totalSec: Math.round(minutes) * 60, untilAt: null };
}
