'use client';

import { useTranslations } from 'next-intl';
import { useState, type CSSProperties } from 'react';
import { useMediaQuery } from 'usehooks-ts';
import { DayLine } from '@/components/daylight/day-line';
import { Sign } from '@/components/daylight/sign';
import { formatDuration, formatUntil } from '@/lib/format';
import { startHref } from '@/lib/routes';
import { StartLink } from '../article/start';
import { useNow } from '../ends-at';
import { Opening } from '../page-hero';

interface IPicked {
  // 0 is no end.
  totalSec: number;
  untilAt: number | null;
}

const PRESETS: Record<number, string> = {
  0: 'pinf',
  15: 'p15',
  30: 'p30',
  45: 'p45',
  60: 'p60',
  120: 'p120',
  240: 'p240',
};
const DAY = 86_400_000;
const pad = (n: number): string => String(n).padStart(2, '0');

const secondsOf = ({ totalSec, untilAt }: IPicked, now: number): number =>
  untilAt === null ? totalSec : Math.max(0, Math.round((untilAt - now) / 1000));

function hrefOf({ totalSec, untilAt }: IPicked, now: number): string {
  if (untilAt !== null && untilAt > now && untilAt - now < DAY) {
    const end = new Date(untilAt);
    return `/?until=${pad(end.getHours())}-${pad(end.getMinutes())}`;
  }
  const minutes = Math.max(untilAt === null ? 0 : 1, Math.round(secondsOf({ totalSec, untilAt }, now) / 60));
  const preset = PRESETS[minutes];
  return preset ? startHref(preset, 'standard') : `${startHref('custom', 'standard')}&minutes=${String(minutes)}`;
}

function words(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h > 0 ? `${String(h)} h` : '', m > 0 || h === 0 ? `${String(m)} min` : ''].filter(Boolean).join(' ');
}

// The top of a length page: the length as a very large number, one button, and the day line to change it.
export function LengthOpening({ h1, minutes }: { h1: string; minutes: number }) {
  const t = useTranslations('tool');
  const wide = useMediaQuery('(min-width: 1000px)', { defaultValue: true, initializeWithValue: false });
  const now = useNow();
  const [picked, setPicked] = useState<IPicked>({ totalSec: minutes * 60, untilAt: null });
  const seconds = secondsOf(picked, now ?? 0);
  const open = picked.untilAt === null && picked.totalSec === 0;
  const digits = open ? t('glance.set.noEndCap') : formatDuration(seconds);
  const length = open ? t('glance.set.noEnd') : words(Math.ceil(seconds / 60));
  const end = open || now === null ? null : formatUntil(picked.untilAt ?? now + seconds * 1000, now);
  return (
    <Opening light={{ p: 0.5, slat: 0.2 }}>
      <div className="grid gap-x-10 gap-y-6 py-6 pb-10 min-[1000px]:grid-cols-[minmax(0,1fr)_auto] min-[1000px]:py-6">
        <div className="min-[1000px]:col-start-1">
          <p className="m-0 mb-2 flex items-center gap-2 type-body font-semibold">
            <Sign state="idle" />
            {t('glance.pill.idle')}
          </p>
          <h1 className="m-0 max-w-[20ch] type-title">{h1}</h1>
        </div>
        <p
          className="m-0 at-big tabular-nums min-[1000px]:col-start-2 min-[1000px]:row-span-2 min-[1000px]:row-start-1 min-[1000px]:self-center"
          style={{ '--n': digits.length } as CSSProperties}
        >
          {digits}
        </p>
        <div id="s-tool" className="grid scroll-mt-6 content-start gap-3 min-[1000px]:col-start-1">
          <StartLink href={hrefOf(picked, now ?? 0)} label={t('glance.set.cta', { len: length })} />
          <p className="m-0 type-body">
            {open ? t('glance.set.noteOpen') : t('glance.set.note', { time: end ?? '…' })}
          </p>
        </div>
        <div className="mt-2 min-h-[190px] min-[1000px]:col-span-2 min-[1000px]:min-h-[112px]">
          {now !== null && (
            <DayLine
              totalSec={picked.totalSec}
              untilAt={picked.untilAt}
              now={now}
              lang="en"
              fmt={12}
              compact={!wide}
              onChange={setPicked}
            />
          )}
        </div>
      </div>
    </Opening>
  );
}
