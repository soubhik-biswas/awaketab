'use client';

import { useId, useRef, type RefObject } from 'react';
import { useTranslations } from 'next-intl';
import { useMediaQuery, useResizeObserver } from 'usehooks-ts';
import { Button } from '@/components/ui/button';
import type { TClockFmt } from '@/lib/tool/clock';
import { BASE_COMPACT, BASE_WIDE, wideRow } from '@/lib/tool/day-scale';
import type { TToolLang } from '@/lib/tool/strings';
import type { TWakeState } from '@/lib/wake';
import { cn } from '@/lib/utils';
import { minutesOf, useEntry, type ILengthValue } from './day-line-entry';
import { InlineEntry } from './day-line-field';
import { TypeSheet } from './day-line-sheet';
import { DayTrack } from './day-line-track';

interface IDayLineProps {
  // 0 is no end.
  totalSec: number;
  // A typed end time. It stays put while the clock moves.
  untilAt: number | null;
  now: number;
  lang: TToolLang;
  fmt: TClockFmt;
  // The phone form. A column too narrow for the desktop row takes it too.
  compact: boolean;
  // The browser is being asked for the lock, so nothing can be moved.
  asking?: boolean;
  onChange: (v: ILengthValue) => void;
  onSubmit?: () => void;
}

const LENGTHS = [15, 30, 60, 120] as const;

const LENGTH =
  'h-11 rounded-[10px] border-0 text-[17px] leading-none font-medium shadow-none disabled:bg-transparent disabled:text-ink-2 aria-pressed:bg-ink aria-pressed:font-bold aria-pressed:text-on-ink aria-pressed:hover:bg-ink disabled:aria-pressed:bg-transparent disabled:aria-pressed:text-ink-2 disabled:aria-pressed:shadow-[inset_0_0_0_1.5px_var(--edge)]';

export function DayLine({
  totalSec,
  untilAt,
  now,
  lang,
  fmt,
  compact,
  asking = false,
  onChange,
  onSubmit,
}: IDayLineProps) {
  const t = useTranslations('tool');
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const size = useResizeObserver({ ref: box as RefObject<HTMLDivElement>, box: 'border-box' });
  const measured = size.width ?? 0;
  const width = measured > 0 ? measured : compact ? 350 : 1248;
  // Phones, upright or on their side. Anything larger has room for the field itself.
  const small = useMediaQuery('(max-width: 599px), (max-height: 480px)');
  const entry = useEntry({ totalSec, untilAt, now, lang, fmt, onChange });
  const min = minutesOf({ totalSec, untilAt }, now);

  const names = LENGTHS.map((_, i) => t(`glance.len.${i}`));
  const noEnd = t('glance.len.4');
  const row = compact
    ? null
    : wideRow(
        width,
        LENGTHS.map((m, i) => ({ min: m, text: names[i] ?? '' })),
        noEnd,
        t('daylight.line.orType'),
      );
  const pressed = (m: number) => untilAt === null && totalSec === m * 60;
  const pick = (m: number | null) => {
    entry.clear();
    if (untilAt !== null || m !== min) onChange({ totalSec: m === null ? 0 : m * 60, untilAt: null });
  };
  const ends = entry.end === null ? null : t('glance.face.ends', { time: entry.end });
  const answer = ends === null ? t('daylight.line.stays') : `${ends} · ${entry.length ?? ''}`;

  return (
    <div ref={box} data-slot="day-line" className="relative w-full text-ink">
      <div className={row ? 'relative h-11' : undefined}>
        <div
          role="group"
          aria-label={t('daylight.line.lengths')}
          className={row ? 'h-11' : '-mx-1.5 mb-2 flex justify-between'}
        >
          {LENGTHS.map((m, i) => {
            const place = row?.lengths[i];
            return (
              <Button
                key={m}
                variant="ghost"
                disabled={asking}
                aria-pressed={pressed(m)}
                aria-label={row ? undefined : names[i]}
                onClick={() => pick(m)}
                className={cn(LENGTH, row ? 'absolute top-0 px-0' : 'min-w-13 px-1.5')}
                style={place ? { insetInlineStart: place.left, width: place.width } : undefined}
              >
                {row ? names[i] : t(`daylight.line.short.${i}`)}
              </Button>
            );
          })}
          <Button
            variant="ghost"
            disabled={asking}
            aria-pressed={min === null}
            onClick={() => pick(null)}
            className={cn(
              LENGTH,
              row ? 'absolute end-0 top-0 px-0' : 'min-w-13 shrink px-1.5 leading-[1.15] whitespace-normal',
            )}
            style={row ? { width: row.endWidth } : undefined}
          >
            {noEnd}
          </Button>
        </div>
        {row ? (
          <InlineEntry
            id={`${id}-field`}
            entry={entry}
            answer={answer}
            disabled={asking}
            wide={row.field}
            onSubmit={onSubmit}
          />
        ) : null}
      </div>

      <DayTrack
        min={min}
        base={row ? BASE_WIDE : BASE_COMPACT}
        width={width}
        now={now}
        lang={lang}
        fmt={fmt}
        end={width < 600 ? entry.endShort : entry.end}
        spoken={ends === null ? noEnd : `${ends}, ${entry.length ?? ''}`}
        disabled={asking}
        onMinutes={pick}
      />

      {row ? null : small ? (
        <TypeSheet id={`${id}-sheet`} entry={entry} disabled={asking} onSubmit={onSubmit} />
      ) : (
        <InlineEntry
          id={`${id}-field`}
          entry={entry}
          answer={answer}
          disabled={asking}
          wide={null}
          onSubmit={onSubmit}
        />
      )}
    </div>
  );
}

interface ITimeLineProps {
  // The share of the session that has passed, 0 to 1.
  p: number;
  state: TWakeState;
  start: string;
  // Null when there is no end.
  end: string | null;
  className?: string;
}

const COLOUR: Record<TWakeState, string> = {
  idle: 'var(--edge)',
  starting: 'var(--edge)',
  running: 'var(--awake)',
  fallback: 'var(--awake)',
  paused: 'var(--paused)',
  needsyou: 'var(--paused)',
  blocked: 'var(--blocked)',
  unsupported: 'var(--info)',
  ended: 'var(--edge)',
};

const DASHED: readonly TWakeState[] = ['starting', 'paused', 'needsyou'];

// The day line while a session runs. It only shows the time, so it is one picture to a screen reader.
export function TimeLine({ p, state, start, end, className }: ITimeLineProps) {
  const t = useTranslations('tool.daylight.line');
  const colour = COLOUR[state];
  const dashed = DASHED.includes(state);
  const move = { transform: `translateX(${Math.min(1, Math.max(0, p)) * 100}%)` };
  const slide = 'absolute inset-0 transition-transform duration-light ease-light motion-reduce:transition-none';
  return (
    <div
      role="img"
      aria-label={end === null ? t('startedOpen', { start }) : t('started', { start, end })}
      data-slot="time-line"
      className={cn('relative w-full text-ink', className)}
    >
      <div className="relative h-11">
        <div className="absolute inset-x-0 top-[21px] h-0.5 bg-ink-2" />
        <div className="absolute inset-x-0 top-[17px] h-2.5 overflow-hidden rounded-[5px]">
          <div
            className={slide}
            style={{
              ...move,
              background: dashed ? `repeating-linear-gradient(90deg, ${colour} 0 14px, transparent 14px 22px)` : colour,
            }}
          />
        </div>
        <div className={slide} style={move}>
          <span
            className="absolute -start-2.5 top-3 size-5 rounded-full border-[5px] bg-sheet"
            style={{ borderColor: colour }}
          />
        </div>
      </div>
      <div className="flex justify-between gap-3 type-body leading-[1.3]">
        <span className={cn('text-ink-2', state === 'paused' && 'max-[599px]:hidden')}>{start}</span>
        {end === null ? null : <span className="ms-auto text-end font-bold">{end}</span>}
      </div>
    </div>
  );
}
