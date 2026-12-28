import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Slider } from 'radix-ui';
import type { TClockFmt } from '@/lib/tool/clock';
import { dragMinutes, keyMinutes, lineLabels, scaleFor, WEEK_MIN } from '@/lib/tool/day-scale';
import type { TToolLang } from '@/lib/tool/strings';
import { cn } from '@/lib/utils';

interface IDayTrackProps {
  // Minutes from now, null for no end.
  min: number | null;
  // The minutes the line shows before a longer length stretches it.
  base: number;
  width: number;
  now: number;
  lang: TToolLang;
  fmt: TClockFmt;
  end: string | null;
  // "Ends at 12:26 PM, 1 h", what the handle says to a screen reader.
  spoken: string;
  disabled: boolean;
  onMinutes: (min: number | null) => void;
}

const DASHES = 'repeating-linear-gradient(90deg, var(--edge) 0 14px, transparent 14px 22px)';

const PLACE = {
  start: 'start-0',
  center: '-translate-x-1/2',
  end: 'end-0',
} as const;

export function DayTrack({ min, base, width, now, lang, fmt, end, spoken, disabled, onMinutes }: IDayTrackProps) {
  const t = useTranslations('tool.daylight.line');
  // The scale a drag began with. It stays until the finger lifts, so the line never slips under it.
  const [held, setHeld] = useState<number | null>(null);
  const total = held ?? (min === null ? base : scaleFor(min, base));
  const v = min === null ? 1 : Math.min(1, min / total);
  const endText = end ?? t('untilStop');
  const labels = lineLabels({ now, total, v: min === null ? null : v, width, nowText: t('now'), endText, lang, fmt });
  const drop = () => setHeld(null);

  return (
    <div className="relative h-[74px]">
      <div aria-hidden="true">
        {labels.ticks.map(({ x, text }) => (
          <span key={x} className="absolute top-7 -translate-x-1/2" style={{ insetInlineStart: `${x * 100}%` }}>
            <span className="mx-auto block h-2.5 w-[1.5px] bg-ink-2" />
            {text ? (
              <span className="absolute start-1/2 top-[19px] -translate-x-1/2 text-[15px] leading-[1.3] whitespace-nowrap text-ink-2">
                {text}
              </span>
            ) : null}
          </span>
        ))}
        {labels.showNow ? (
          <span className="absolute start-0 top-[47px] text-[15px] leading-[1.3] font-semibold">{t('now')}</span>
        ) : null}
        <span
          className={cn(
            'absolute top-[45px] text-[19px] leading-[1.25] font-bold whitespace-nowrap',
            PLACE[labels.end],
          )}
          style={labels.end === 'center' ? { insetInlineStart: `${v * 100}%` } : undefined}
        >
          {endText}
        </span>
      </div>

      <Slider.Root
        min={0}
        max={total}
        step={5}
        value={[Math.min(min ?? total, total)]}
        disabled={disabled}
        className={cn(
          'relative flex h-11 w-full touch-none items-center select-none',
          disabled ? 'cursor-not-allowed' : 'cursor-pointer',
        )}
        onPointerDown={(e) => {
          if (e.button !== 0) e.preventDefault();
          else if (!disabled) setHeld(total);
        }}
        onPointerUp={drop}
        onLostPointerCapture={drop}
        onValueChange={([raw]) => {
          if (raw !== undefined) onMinutes(dragMinutes(raw, total));
        }}
        onKeyDown={(e) => {
          if (disabled || e.altKey || e.ctrlKey || e.metaKey) return;
          const next = keyMinutes(e.key, min, base);
          if (next === undefined) return;
          // The timer has its own arrow keys, so a key the handle has used goes no further.
          e.preventDefault();
          e.stopPropagation();
          onMinutes(next);
        }}
      >
        <Slider.Track className="absolute inset-x-0 top-[21px] h-0.5 bg-ink-2" />
        <Slider.Range
          className={cn(
            'absolute top-[17px] h-2.5 rounded-s-[5px]',
            min === null ? 'bg-linear-to-r from-ink from-70% to-transparent' : 'rounded-e-[5px]',
            min !== null && !disabled && 'bg-ink',
          )}
          style={disabled ? { background: DASHES } : undefined}
        />
        <Slider.Thumb
          aria-label={t('endTime')}
          aria-valuemin={1}
          aria-valuemax={WEEK_MIN}
          aria-valuenow={min ?? WEEK_MIN}
          aria-valuetext={spoken}
          className={cn(
            'group/handle relative block size-11 outline-none',
            disabled ? 'cursor-not-allowed' : 'cursor-ew-resize',
          )}
          // Radix keeps the handle inside the track. This puts its middle back on the true time.
          style={{ transform: `translateX(${44 * v - 22}px)` }}
        >
          <span
            className={cn(
              'pointer-events-none absolute top-[5px] left-[11px] flex h-[34px] w-[22px] items-center justify-center gap-1 rounded-key border-[2.5px] border-ink bg-sheet shadow-e1 outline-ink transition-transform duration-press ease-out',
              'group-focus-visible/handle:outline-3 group-focus-visible/handle:outline-offset-3',
              !disabled && 'group-hover/handle:scale-[1.06] group-hover/handle:shadow-e2',
              held !== null && 'scale-[1.12] group-hover/handle:scale-[1.12]',
              disabled && 'border-dashed border-edge shadow-none',
              min === null && 'opacity-0 group-focus-visible/handle:opacity-100',
            )}
          >
            <span className={cn('h-3 w-[1.5px]', disabled ? 'bg-edge' : 'bg-ink')} />
            <span className={cn('h-3 w-[1.5px]', disabled ? 'bg-edge' : 'bg-ink')} />
          </span>
        </Slider.Thumb>
      </Slider.Root>
    </div>
  );
}
