'use client';

import type { CSSProperties } from 'react';
import { formatUntil } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useNow } from '../ends-at';

interface ILengthLink {
  href: string;
  label: string;
  minutes: number;
}

// Every length page as a bar as long as its session, with the end time for a start now.
export function LengthBars({ items, current }: { items: readonly ILengthLink[]; current: string }) {
  const now = useNow();
  const longest = Math.max(...items.map((item) => item.minutes));
  const ends = (minutes: number): string => (now === null ? '…' : formatUntil(now + minutes * 60_000, now));
  return (
    <>
      <p className="m-0 mb-5 type-body text-ink-2">
        Each has its own page to bookmark. The end times are for a start{' '}
        {now === null ? 'now' : `at ${formatUntil(now, now)}`}.
      </p>
      <nav aria-label="Lengths">
        <ul role="list" className="m-0 list-none p-0">
          {items.map((item) => {
            const here = item.href === current;
            return (
              <li key={item.href} className="border-t border-line">
                <a
                  href={item.href}
                  aria-current={here ? 'page' : undefined}
                  aria-label={
                    now === null
                      ? `Keep awake for ${item.label}`
                      : `Keep awake for ${item.label}, ends ${ends(item.minutes)}`
                  }
                  className={cn(
                    'group grid min-h-13 grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 type-body text-ink no-underline min-[700px]:grid-cols-[88px_minmax(0,1fr)_150px]',
                    here && 'font-bold',
                  )}
                >
                  <b className="font-semibold underline-offset-4 group-hover:underline">{item.label}</b>
                  <span aria-hidden="true" className="h-7">
                    <i
                      className={cn('block h-full w-(--bar) rounded-xs', here ? 'bg-ink' : 'bg-edge')}
                      style={{ '--bar': `${((item.minutes / longest) * 100).toFixed(1)}%` } as CSSProperties}
                    />
                  </span>
                  <span className="text-end">{ends(item.minutes)}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
