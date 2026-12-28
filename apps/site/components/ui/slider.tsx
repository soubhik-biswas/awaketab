'use client';

import * as React from 'react';
import { cn } from 'cn';
import { Slider as SliderPrimitive } from 'radix-ui';

const PAGE_SHARE = 0.2;

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  step = 1,
  onKeyDown,
  onValueChange,
  onValueCommit,
  'aria-label': label,
  'aria-labelledby': labelledBy,
  'aria-valuetext': valueText,
  ...props
}: React.ComponentProps<typeof SliderPrimitive.Root>) {
  const values = value ?? defaultValue ?? [min];

  // Radix pages by ten steps. A page here is a fifth of the whole range, whatever the step is.
  const page = (event: React.KeyboardEvent<HTMLSpanElement>) => {
    onKeyDown?.(event);
    const current = value?.[0];
    const up = event.key === 'PageUp';
    if (event.defaultPrevented || props.disabled || current === undefined || value?.length !== 1) return;
    if (!up && event.key !== 'PageDown') return;
    event.preventDefault();
    const move = Math.max(step, Math.round(((max - min) * PAGE_SHARE) / step) * step);
    const next = Math.min(max, Math.max(min, current + (up ? move : -move)));
    if (next === current) return;
    onValueChange?.([next]);
    onValueCommit?.([next]);
  };

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      min={min}
      max={max}
      step={step}
      {...(value ? { value } : { defaultValue: values })}
      {...(onValueChange ? { onValueChange } : {})}
      {...(onValueCommit ? { onValueCommit } : {})}
      className={cn(
        'relative flex h-11 w-full cursor-pointer touch-none items-center select-none data-[disabled]:cursor-not-allowed data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-44 data-[orientation=vertical]:w-11 data-[orientation=vertical]:flex-col',
        className,
      )}
      onKeyDown={page}
      {...props}
    >
      <SliderPrimitive.Track
        data-slot="slider-track"
        className="relative grow rounded-full bg-edge data-[orientation=horizontal]:h-1 data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1"
      >
        <SliderPrimitive.Range
          data-slot="slider-range"
          className="absolute rounded-full bg-ink data-[disabled]:bg-edge data-[orientation=horizontal]:top-1/2 data-[orientation=horizontal]:h-2.5 data-[orientation=horizontal]:-translate-y-1/2 data-[orientation=vertical]:left-1/2 data-[orientation=vertical]:w-2.5 data-[orientation=vertical]:-translate-x-1/2"
        />
      </SliderPrimitive.Track>
      {values.map((_, index) => (
        <SliderPrimitive.Thumb
          key={index}
          data-slot="slider-thumb"
          aria-label={label}
          aria-labelledby={labelledBy}
          aria-valuetext={valueText}
          className="relative block h-[34px] w-[22px] shrink-0 cursor-ew-resize rounded-key border-[2.5px] border-ink bg-sheet bg-[linear-gradient(90deg,transparent_5px,var(--ink)_5px_6.5px,transparent_6.5px_10.5px,var(--ink)_10.5px_12px,transparent_12px)] bg-[length:100%_12px] bg-center bg-no-repeat shadow-e1 [transition:scale_var(--time-press)_var(--ease-out),box-shadow_var(--time-quick)_var(--ease-out)] after:absolute after:-inset-x-3.5 after:-inset-y-2 hover:shadow-e2 motion-safe:hover:scale-106 motion-safe:active:scale-112 data-[disabled]:scale-100 data-[disabled]:cursor-not-allowed data-[disabled]:border-dashed data-[disabled]:border-edge data-[disabled]:bg-none data-[disabled]:shadow-none"
        />
      ))}
    </SliderPrimitive.Root>
  );
}

export { Slider };
