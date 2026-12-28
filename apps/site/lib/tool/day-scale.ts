import { clockTime, type TClockFmt } from '@/lib/tool/clock';
import type { TToolLang } from '@/lib/tool/strings';

export const WEEK_MIN = 10_080;
export const BASE_WIDE = 270;
export const BASE_COMPACT = 180;

const STEP = 5;
// Each is a little longer than 12 hours, a day, three days and a week, so those lengths still fit on their own scale.
const STRETCH = [750, 1500, 4500, 10_800] as const;
const LONGEST = 10_800;

const room = (total: number): number => Math.round(total * 0.96);

// How many minutes the whole line shows for a length.
export function scaleFor(min: number, base: number): number {
  return [base, ...STRETCH].find((total) => min <= room(total)) ?? LONGEST;
}

// A drag may go one step past what the scale holds, so letting go there stretches the line.
function dragLimit(total: number): number {
  return Math.min(WEEK_MIN, Math.floor(room(total) / STEP) * STEP + STEP);
}

export function dragMinutes(raw: number, total: number): number {
  return Math.min(dragLimit(total), Math.max(STEP, Math.round(raw / STEP) * STEP));
}

const KEY_STEP: Record<string, number> = {
  ArrowRight: STEP,
  ArrowUp: STEP,
  ArrowLeft: -STEP,
  ArrowDown: -STEP,
  PageUp: 60,
  PageDown: -60,
};

// The length a key gives. A null length is "no end"; undefined means the key is not one of the handle's.
export function keyMinutes(key: string, min: number | null, base: number): number | null | undefined {
  if (key === 'Home') return 1;
  if (key === 'End') return null;
  const step = KEY_STEP[key];
  if (step === undefined) return undefined;
  if (min === null) return step > 0 ? null : dragLimit(base) + step;
  const next = step > 0 ? Math.floor(min / STEP) * STEP + step : Math.ceil(min / STEP) * STEP + step;
  return Math.min(WEEK_MIN, Math.max(1, next));
}

// Text width without measuring it, close enough to keep two labels apart.
export function textWidth(text: string, px: number): number {
  let em = 0;
  for (const c of text) {
    if (/\p{M}/u.test(c)) continue;
    if (/[\u3000-\u9fff\uff00-\uffef]/.test(c)) em += 1;
    else if (/[\s.,:;'’|·ijlIt]/.test(c)) em += 0.29;
    else if (/[mwMW]/.test(c)) em += 0.86;
    else if (/\p{Lu}/u.test(c)) em += 0.66;
    else em += 0.57;
  }
  return em * px;
}

interface ITick {
  at: number;
  // Its place on the line, 0 to 1.
  x: number;
  midnight: boolean;
}

// Full hours on a short line, every second or fourth one on a longer line, midnights on the longest.
export function ticksFor(now: number, total: number): ITick[] {
  const every = total <= 300 ? 1 : total <= 750 ? 2 : total <= 1500 ? 4 : 24;
  const out: ITick[] = [];
  const d = new Date(now);
  for (;;) {
    d.setHours(every === 24 ? 24 : d.getHours() + 1, 0, 0, 0);
    const x = (d.getTime() - now) / 60_000 / total;
    if (!(x < 1)) return out;
    if (every === 24 || d.getHours() % every === 0) out.push({ at: d.getTime(), x, midnight: every === 24 });
  }
}

const HOUR_MARK: Partial<Record<TToolLang, string>> = { ja: '時', zh: '点', hi: ' बजे' };

function tickText(tick: ITick, lang: TToolLang, fmt: TClockFmt): string {
  if (tick.midnight) return new Intl.DateTimeFormat(lang, { weekday: 'short' }).format(new Date(tick.at));
  const time = clockTime(tick.at, lang, fmt);
  return fmt === 24 ? time : `${time.replace(':00', '')}${HOUR_MARK[lang] ?? ''}`;
}

interface ILabelsInput {
  now: number;
  total: number;
  // The handle's place on the line, 0 to 1. Null when there is no end.
  v: number | null;
  width: number;
  nowText: string;
  endText: string;
  lang: TToolLang;
  fmt: TClockFmt;
}

interface ILabels {
  end: 'start' | 'center' | 'end';
  showNow: boolean;
  ticks: { x: number; text: string | null }[];
}

const TICK_PX = 15;
const END_PX = 19.5;
const GAP = 10;

// Which labels under the line fit. The end time always shows; "Now" and the hours give way to it.
export function lineLabels({ now, total, v, width, nowText, endText, lang, fmt }: ILabelsInput): ILabels {
  const endW = textWidth(endText, END_PX);
  const centre = v === null ? width : v * width;
  const end = centre + endW / 2 > width ? 'end' : centre < endW / 2 ? 'start' : 'center';
  const endLeft = end === 'end' ? width - endW : end === 'start' ? 0 : centre - endW / 2;
  const nowW = textWidth(nowText, TICK_PX);
  const showNow = nowW + GAP - 2 <= endLeft;
  if (v === null) return { end, showNow, ticks: [] };

  const taken: [number, number][] = [[endLeft, endLeft + endW]];
  if (showNow) taken.push([0, nowW]);
  const ticks = ticksFor(now, total).map((tick) => {
    const text = tickText(tick, lang, fmt);
    const half = textWidth(text, TICK_PX) / 2;
    const left = tick.x * width - half;
    const right = left + 2 * half;
    const fits = left >= 0 && right <= width && taken.every(([a, b]) => right + GAP <= a || left - GAP >= b);
    if (fits) taken.push([left, right]);
    return { x: tick.x, text: fits ? text : null };
  });
  return { end, showNow, ticks };
}

interface IWideRow {
  lengths: { left: number; width: number }[];
  endWidth: number;
  field: { left: number; width: number };
}

const FIELD_W = 270;
const FIELD_MIN = 240;

// The desktop row above the line: each length over its own place, moved left only as far as its neighbour needs, then
// the field and "No end". Null when the column is too narrow for that, so the phone form takes over.
export function wideRow(
  width: number,
  lengths: readonly { min: number; text: string }[],
  endText: string,
  orText: string,
): IWideRow | null {
  const out: IWideRow['lengths'] = [];
  let limit = width;
  for (const [i, { min, text }] of [...lengths.entries()].reverse()) {
    // The first two stand close together, so they get the smaller padding.
    const w = Math.max(56, Math.ceil(textWidth(text, 17.5)) + (i < 2 ? 16 : 28));
    const left = Math.min((min / BASE_WIDE) * width - w / 2, limit - w);
    out.unshift({ left: Math.round(left), width: w });
    limit = left;
  }
  if (limit < -8) return null;

  const endWidth = Math.max(56, Math.ceil(textWidth(endText, 17.5)) + 28);
  const last = out.at(-1);
  const fieldLeft = Math.round(Math.max(width * 0.51, last ? last.left + last.width + 8 : 0));
  const space = width - endWidth - 12 - fieldLeft - Math.ceil(textWidth(orText, 15)) - 12;
  if (space < FIELD_MIN) return null;
  return { lengths: out, endWidth, field: { left: fieldLeft, width: Math.min(FIELD_W, Math.floor(space)) } };
}
