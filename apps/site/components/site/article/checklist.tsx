'use client';

import { useId } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { createLocalStore, isRecord, useLocalStore } from '@/lib/tool/store';
import { cn } from '@/lib/utils';

type TTicks = Record<string, number[]>;

const EMPTY: TTicks = {};

function parse(raw: unknown): TTicks {
  if (!isRecord(raw) || !isRecord(raw.ticks)) return EMPTY;
  const out: TTicks = {};
  for (const [page, list] of Object.entries(raw.ticks))
    if (Array.isArray(list)) out[page] = list.filter((n): n is number => Number.isInteger(n));
  return out;
}

const ticks = createLocalStore<TTicks>('at.v1.checklists', parse, (value) => ({ v: 1, ticks: value }));

// What to check first. The ticks stay in this browser; the counter template carries {n}.
export function Checklist({
  page,
  items,
  counter,
  large = false,
}: {
  page: string;
  items: readonly string[];
  counter: string;
  large?: boolean;
}) {
  const id = useId();
  const done = useLocalStore(ticks, EMPTY)[page] ?? [];
  const n = done.filter((i) => i < items.length).length;
  const toggle = (i: number, on: boolean): void =>
    ticks.set((all) => {
      const next = (all[page] ?? []).filter((x) => x !== i);
      return { ...all, [page]: on ? [...next, i] : next };
    });
  return (
    <div className="max-w-[760px]">
      <p className="m-0 mb-1 type-small text-ink-2" aria-live="polite">
        {counter.replace('{n}', String(n))}
      </p>
      <ul role="list" className="m-0 list-none p-0">
        {items.map((markup, i) => (
          <li key={i} className="border-b border-line last:border-b-0">
            <label
              htmlFor={`${id}-${String(i)}`}
              className={cn(
                'flex min-h-11 cursor-pointer items-start gap-3 py-2.5',
                large ? 'min-h-16 type-subhead leading-[1.45] font-normal' : 'type-body',
              )}
            >
              <Checkbox
                id={`${id}-${String(i)}`}
                checked={done.includes(i)}
                onCheckedChange={(on) => toggle(i, on === true)}
                className="mt-0.5"
              />
              <span className="at-prose">
                <span dangerouslySetInnerHTML={{ __html: markup }} />
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
