'use client';

import { useRef } from 'react';
import { BellRing, Check, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { COOK_MAX_TIMERS, COOK_NAME_MAX, COOK_QUICK_MIN, type ICookTimer } from '@/lib/embed/timers';
import { cn } from '@/lib/utils';

export interface IKitchenTimersProps {
  timers: ICookTimer[];
  now: number;
  format: (ms: number) => string;
  onAdd: (minutes: number) => void;
  onRename: (id: string, name: string) => void;
  onRemove: (id: string) => void;
}

// Up to three kitchen timers beside the main one, or under it in a narrow frame. A new one is named after its length
// until the cook types a name over it.
export function KitchenTimers({ timers, now, format, onAdd, onRename, onRemove }: IKitchenTimersProps) {
  const t = useTranslations('embed.timers');
  const td = useTranslations('embed.daylight');
  const ts = useTranslations('surfaces.embed.timers');
  const group = useRef<HTMLDivElement | null>(null);
  const none = timers.length === 0;
  const remove = (id: string) => {
    onRemove(id);
    group.current?.focus({ preventScroll: true });
  };
  return (
    <div
      ref={group}
      role="group"
      tabIndex={-1}
      aria-label={t('title')}
      className="flex min-w-0 flex-col gap-2 border-t border-line pt-4 outline-none @min-[600px]:flex-[0_0_304px] @min-[600px]:justify-center @min-[600px]:border-t-0 @min-[600px]:border-s @min-[600px]:ps-6 @min-[600px]:pt-0"
    >
      {none ? <p className="m-0 type-small text-ink-2">{td('timersEmpty')}</p> : null}
      {none ? null : (
        <ul className="m-0 flex list-none flex-col p-0 @min-[600px]:-me-1">
          {timers.map((x, i) => {
            const done = x.doneAt !== null;
            const length = ts('quick', { minutes: Math.round(x.durationMs / 60_000) });
            const name = x.name.trim() || length;
            const afterDone = i > 0 && timers[i - 1]?.doneAt !== null;
            return (
              <li
                key={x.id}
                className={cn(
                  'flex min-h-16 items-center gap-3 ps-1 text-[19px]',
                  done ? 'rounded-control bg-ink ps-3 text-on-ink' : i > 0 && !afterDone && 'border-t border-line',
                )}
              >
                {done ? (
                  <span role="alert" className="flex min-w-0 flex-1 items-center gap-3">
                    <BellRing className="size-5 flex-none" strokeWidth={1.75} aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
                    <b className="text-[26px] font-semibold tracking-[-0.02em]">{ts('finished')}</b>
                  </span>
                ) : (
                  <>
                    <Input
                      type="text"
                      value={x.name}
                      placeholder={length}
                      maxLength={COOK_NAME_MAX}
                      autoComplete="off"
                      enterKeyHint="done"
                      aria-label={td('nameLabel', { length })}
                      onChange={(e) => onRename(x.id, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') e.currentTarget.blur();
                      }}
                      className="h-16 min-w-0 flex-1 truncate border-0 bg-transparent px-0 font-medium text-[19px]! underline decoration-edge decoration-dotted underline-offset-4 shadow-none"
                    />
                    <b className="text-[26px] font-semibold tracking-[-0.02em] tabular-nums">
                      {format(x.endsAt - now)}
                    </b>
                  </>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={done ? td('clear', { name }) : ts('remove', { name })}
                  onClick={() => remove(x.id)}
                  className={cn(
                    'size-16',
                    done &&
                      'text-on-ink hover:bg-on-ink/15 focus-visible:-outline-offset-4 focus-visible:outline-on-ink active:bg-on-ink/25',
                  )}
                >
                  {done ? <Check aria-hidden="true" /> : <X aria-hidden="true" />}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      {timers.length < COOK_MAX_TIMERS ? (
        <>
          {none ? null : <p className="m-0 type-small text-ink-2">{td('timersAdd')}</p>}
          <div className="grid grid-cols-4 gap-2">
            {COOK_QUICK_MIN.map((min) => (
              <Button
                key={min}
                type="button"
                variant="secondary"
                aria-label={t('addLabel', { minutes: min })}
                onClick={() => onAdd(min)}
                className="min-h-16 min-w-0 flex-col gap-1 px-0 text-[22px]!"
              >
                {min}
                {none ? <small className="text-[13px] font-medium">{td('minutes')}</small> : null}
              </Button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
