'use client';

import * as React from 'react';
import { cn } from 'cn';
import type { LucideIcon } from 'lucide-react';
import { RadioGroup as RadioGroupPrimitive } from 'radix-ui';

import { heavyCopy, HEAVY_COPY, Marker } from '@/components/ui/marker';

interface ISegmentOption {
  value: string;
  label: React.ReactNode;
  icon?: LucideIcon;
  disabled?: boolean;
}

export interface ISegmentedControlProps extends Omit<
  React.ComponentProps<typeof RadioGroupPrimitive.Root>,
  'children' | 'orientation'
> {
  options: ISegmentOption[];
}

export function SegmentedControl({ options, className, ...props }: ISegmentedControlProps) {
  return (
    <RadioGroupPrimitive.Root
      data-slot="segmented-control"
      orientation="horizontal"
      className={cn(
        'group/segments relative isolate flex gap-0.5 rounded-control bg-well p-1 inset-ring-[1.5px] inset-ring-edge',
        className,
      )}
      {...props}
    >
      <Marker className="-z-1 rounded-key bg-ink" />
      {options.map(({ value, label, icon: Icon, disabled }) => (
        <RadioGroupPrimitive.Item
          key={value}
          value={value}
          disabled={disabled}
          className={cn(
            'relative inline-flex min-h-11 min-w-0 flex-auto cursor-pointer items-center justify-center gap-2 rounded-key border-0 bg-transparent px-[11px] py-1 text-center type-body leading-tight font-medium text-ink [transition:background-color_var(--time-quick)_var(--ease-out),color_var(--time-quick)_var(--ease-out)] group-data-[marker=on]/segments:data-[state=checked]:bg-transparent hover:bg-ink/9 focus-visible:z-1 disabled:cursor-not-allowed disabled:bg-transparent disabled:text-ink-2 disabled:line-through data-[state=checked]:bg-ink data-[state=checked]:font-semibold data-[state=checked]:text-on-ink data-text:after:font-semibold',
            Icon ? undefined : HEAVY_COPY,
          )}
          {...(Icon ? {} : heavyCopy(label))}
        >
          {Icon ? <Icon className="size-5 shrink-0" strokeWidth={1.75} aria-hidden="true" /> : null}
          {label}
        </RadioGroupPrimitive.Item>
      ))}
    </RadioGroupPrimitive.Root>
  );
}
