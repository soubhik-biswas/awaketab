'use client';

import { useTranslations } from 'next-intl';
import { useMediaQuery } from 'usehooks-ts';
import { Sign } from '@/components/daylight/sign';
import { formatTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { StartLink } from '../article/start';
import { DataTable, tx } from '../blocks';
import { useNow } from '../ends-at';
import { Opening } from '../page-hero';

const HOUR = 3_600_000;

// The next time the clock shows this hour and minute.
function nextAt(now: number, hour: number, minute: number): number {
  const end = new Date(now);
  end.setHours(hour, minute, 0, 0);
  if (end.getTime() <= now) end.setDate(end.getDate() + 1);
  return end.getTime();
}

const isToday = (end: number, now: number): boolean => new Date(end).toDateString() === new Date(now).toDateString();

function lengthWords(ms: number): string {
  const total = Math.max(1, Math.ceil(ms / 60_000));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return [h > 0 ? `${String(h)} h` : '', m > 0 ? `${String(m)} min` : ''].filter(Boolean).join(' ');
}

interface IPane {
  at: number;
  share: number;
  label: string;
}

// One pane for every hour on the clock; the first and the last are as wide as the part of the hour they cover.
function panesOf(now: number, end: number): IPane[] {
  const out: IPane[] = [];
  let from = now;
  while (from < end && out.length < 25) {
    const edge = new Date(from);
    edge.setMinutes(60, 0, 0);
    const to = Math.min(edge.getTime(), end);
    out.push({
      at: from,
      share: (to - from) / HOUR,
      label: from === now ? '' : String(new Date(from).getHours() % 12 || 12),
    });
    from = to;
  }
  return out;
}

function Panes({ now, end, time }: { now: number | null; end: number; time: string }) {
  const wide = useMediaQuery('(min-width: 700px)', { defaultValue: true, initializeWithValue: false });
  const panes = now === null ? [] : panesOf(now, end);
  const step = Math.ceil(panes.length / (wide ? 13 : 6));
  const start = now === null ? '' : formatTime(now);
  return (
    <div
      role="img"
      aria-label={now === null ? `Until ${time}` : `From now, ${start}, to ${time}`}
      className="mt-8 min-h-[240px] min-[700px]:min-h-[310px]"
    >
      <div
        className={cn(
          'at-panes flex h-[170px] min-[700px]:h-[240px]',
          panes.length > 12 ? 'gap-0.5' : 'gap-1 min-[700px]:gap-2',
        )}
      >
        {panes.map((pane) => (
          <i key={pane.at} className="min-w-0 basis-0" style={{ flexGrow: pane.share }} />
        ))}
      </div>
      <div
        className={cn('flex h-8 items-center type-small', panes.length > 12 ? 'gap-0.5' : 'gap-1 min-[700px]:gap-2')}
      >
        {panes.map((pane, i) => (
          <span key={pane.at} className="relative h-full min-w-0 basis-0" style={{ flexGrow: pane.share }}>
            {pane.label && i % step === 0 && (
              <span className="absolute start-0 top-1.5 -translate-x-1/2">{pane.label}</span>
            )}
          </span>
        ))}
      </div>
      <p className="m-0 flex justify-between gap-4 border-t-2 border-ink pt-2 type-body">
        <span>
          <b className="font-semibold">Now</b> {start}
        </span>
        <b className="font-semibold">{time}</b>
      </p>
    </div>
  );
}

// The top of an until page: the end time in very large type and the hours up to it as panes of light.
export function UntilOpening({
  hour,
  minute,
  time,
  href,
}: {
  hour: number;
  minute: number;
  time: string;
  href: string;
}) {
  const t = useTranslations('tool');
  const now = useNow();
  const end = now === null ? 0 : nextAt(now, hour, minute);
  const today = now === null || isToday(end, now);
  return (
    <Opening>
      <div className="py-5 pb-10">
        <div className="grid gap-6 min-[1000px]:grid-cols-[minmax(0,1fr)_auto] min-[1000px]:items-end min-[1000px]:gap-10">
          <div>
            <p className="m-0 mb-2 flex items-center gap-2 type-body font-semibold">
              <Sign state="idle" />
              {t('glance.pill.idle')}
            </p>
            <h1 className="m-0 type-title">
              Keep your screen awake until{' '}
              <span className="block text-[84px] leading-[0.95] font-medium tracking-[-0.05em] max-[359px]:text-[68px] min-[600px]:text-[128px] min-[1200px]:text-[168px]">
                {time}
              </span>{' '}
              {!today && <span className="mt-2 block">tomorrow</span>}
            </h1>
          </div>
          <div id="s-tool" className="grid scroll-mt-6 gap-3">
            <StartLink href={href} label={`Keep awake until ${time}`} />
            <p className="m-0 type-body">
              {now === null ? (
                '…'
              ) : (
                <>
                  <b className="font-semibold">{lengthWords(end - now)} from now</b>
                  <span className="text-ink-2"> · {today ? 'today' : 'tomorrow'}</span>
                </>
              )}
            </p>
          </div>
        </div>
        <Panes now={now} end={end} time={time} />
      </div>
    </Opening>
  );
}

// Three starts and where each one ends: now, ten minutes before, and after the time has passed.
export function UntilTable({ hour, minute, time }: { hour: number; minute: number; time: string }) {
  const now = useNow();
  const target = new Date(2026, 0, 1, hour, minute).getTime();
  const row = (start: number, end: number) => [
    tx(formatTime(start), true),
    tx(`${isToday(end, start) ? 'Today' : 'Tomorrow'} at ${time}`),
    tx(lengthWords(end - start)),
  ];
  const later = target + 3.5 * HOUR;
  const samples = [target - 10 * 60_000, later].map((start) => row(start, nextAt(start, hour, minute)));
  const current = now === null ? [] : [row(now, nextAt(now, hour, minute))];
  return (
    <DataTable
      label={`When a session until ${time} ends`}
      cols={['You start at', 'It ends', 'Length']}
      rows={[...current, ...samples]}
      template="1fr 1.7fr 1fr"
    />
  );
}
