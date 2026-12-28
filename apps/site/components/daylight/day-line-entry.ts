import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { clockText } from '@/lib/clock-format';
import { clockTime, clockUntil, dayDiff, weekDays, type TClockFmt } from '@/lib/tool/clock';
import { readLength, type TLengthError } from '@/lib/tool/length';
import type { TToolLang } from '@/lib/tool/strings';

export interface ILengthValue {
  totalSec: number;
  untilAt: number | null;
}

interface IEntryInput extends ILengthValue {
  now: number;
  lang: TToolLang;
  fmt: TClockFmt;
  onChange: (v: ILengthValue) => void;
}

interface ITyped {
  text: string;
  reason: TLengthError | null;
  value: ILengthValue;
}

export interface IEntry {
  text: string;
  error: string | null;
  // "12:26 PM", "7:00 AM tomorrow", or null when there is no end.
  end: string | null;
  // The same with only the weekday for a later day ("Wednesday 7:00 AM"), for a line too short for the full date.
  endShort: string | null;
  // "1 h 25 min", or null when there is no end.
  length: string | null;
  // "until 11:30 AM", or null when a length is set.
  until: string | null;
  placeholder: string;
  begin: () => void;
  change: (text: string) => void;
  clear: () => void;
}

const DEFAULT_SEC = 3600;

const same = (a: ILengthValue, b: ILengthValue): boolean =>
  a.untilAt === b.untilAt && (a.untilAt !== null || a.totalSec === b.totalSec);

// Whole minutes left, or null for no end.
export function minutesOf({ totalSec, untilAt }: ILengthValue, now: number): number | null {
  if (untilAt !== null) return Math.max(1, Math.round((untilAt - now) / 60_000));
  return totalSec > 0 ? Math.max(1, Math.round(totalSec / 60)) : null;
}

// What is typed, and what it means. The text goes as soon as the length is set in another way.
export function useEntry({ totalSec, untilAt, now, lang, fmt, onChange }: IEntryInput): IEntry {
  const t = useTranslations('tool');
  const value: ILengthValue = { totalSec, untilAt };
  const [typed, setTyped] = useState<ITyped | null>(null);
  const before = useRef<ILengthValue>(value);
  const current = typed && same(typed.value, value) ? typed : null;

  const min = minutesOf(value, now);
  const days = min === null ? 0 : Math.floor(min / 1440);
  const h = min === null ? 0 : Math.floor((min % 1440) / 60);
  const m = min === null ? 0 : min % 60;
  const length =
    min === null
      ? null
      : [
          days ? t('len.days', { d: days }) : '',
          h && m ? t('len.hm', { h, m }) : h ? t('len.h', { h }) : m ? t('len.min', { m }) : '',
        ]
          .filter(Boolean)
          .join(' ');
  const endAt = untilAt ?? now + totalSec * 1000;
  const end = min === null ? null : clockUntil(endAt, now, lang, fmt, (time) => t('when.tomorrow', { time }));
  const weekday = weekDays(lang)[(new Date(endAt).getDay() + 6) % 7] ?? '';
  const endShort =
    min !== null && dayDiff(now, endAt) > 1 ? t('when.day', { day: weekday, time: clockTime(endAt, lang, fmt) }) : end;

  const until = untilAt === null ? null : t('daylight.line.until', { time: clockTime(untilAt, lang, fmt) });
  const example = clockText(11, 30, lang, fmt);
  const text = current ? current.text : (until ?? '');

  return {
    text,
    error: current?.reason ? t(`daylight.line.error.${current.reason}`, { time: example }) : null,
    end,
    endShort,
    length,
    until,
    placeholder: t('daylight.line.placeholder', { time: example }),
    begin: () => {
      before.current = untilAt === null ? value : { totalSec: DEFAULT_SEC, untilAt: null };
    },
    change: (next) => {
      if (!next.trim()) {
        setTyped({ text: next, reason: null, value: before.current });
        onChange(before.current);
        return;
      }
      const r = readLength(next, now, lang, fmt);
      if (!r.ok) {
        setTyped({ text: next, reason: r.reason, value });
        return;
      }
      const read = { totalSec: r.totalSec, untilAt: r.untilAt };
      setTyped({ text: next, reason: null, value: read });
      onChange(read);
    },
    clear: () => setTyped(null),
  };
}
