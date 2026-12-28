'use client';

import { Play, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { DayLine } from '@/components/daylight/day-line';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { secondsUntil, useGlance, useTickValue } from './context';

const MINUTE = 60_000;

// What a session of the chosen length would do, and the one main button that starts it.
export function StartAct() {
  const g = useGlance();
  const t = useTranslations('tool.daylight.timer');
  const { st, untilAt, indef, offset } = g;
  const starting = st === 'starting';
  const ended = st === 'ended';
  const sec = g.settings.totalSec;
  const endOf = (now: number) => (untilAt === null ? now + sec * 1000 : untilAt + offset);
  const ends = useTickValue((tick) => (indef ? '' : g.until(endOf(tick.now))));
  // For a typed end, or one past midnight, the length says more than the words about installing.
  const more = useTickValue((tick) => {
    if (indef) return t('free');
    const late = new Date(endOf(tick.now)).getDate() !== new Date(tick.now).getDate();
    if (untilAt === null && !late) return t('free');
    return t('in', { dur: g.dur(untilAt === null ? sec : secondsUntil(untilAt, tick.now - offset)) });
  });
  const len = indef ? g.t('set.noEnd') : untilAt === null ? g.dur(sec) : t('until', { time: g.time(untilAt + offset) });
  const label = starting ? g.t('set.starting') : ended ? t('again', { len }) : g.t('set.cta', { len });
  return (
    <>
      <p className="tm-ends">
        <b>{indef ? t('stays') : g.t('face.ends', { time: ends })}</b> <span className="text-ink-2">· {more}</span>
      </p>
      <Button
        size="lg"
        loading={starting}
        onClick={() => g.a.start()}
        className={cn(
          'tm-main',
          starting && 'border-dashed border-edge bg-transparent text-ink shadow-none hover:bg-transparent',
        )}
      >
        {ended ? (
          <RotateCcw strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <Play className="fill-current" aria-hidden="true" />
        )}
        {label}
      </Button>
    </>
  );
}

// The day from now on: a length is a place on it. It moves with the clock once a minute.
export function LengthLine({ compact }: { compact: boolean }) {
  const g = useGlance();
  const now = useTickValue((tick) => Math.floor(tick.now / MINUTE) * MINUTE);
  return (
    <DayLine
      totalSec={g.settings.totalSec}
      untilAt={g.untilAt === null ? null : g.untilAt + g.offset}
      now={now}
      lang={g.lang}
      fmt={g.fmt}
      compact={compact}
      asking={g.st === 'starting'}
      onChange={(v) => g.a.setLength(v.totalSec, v.untilAt === null ? null : v.untilAt - g.offset)}
      onSubmit={() => g.a.start()}
    />
  );
}
