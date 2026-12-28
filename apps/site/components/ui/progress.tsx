'use client';

import * as React from 'react';
import { cn } from 'cn';
import { Progress as ProgressPrimitive } from 'radix-ui';

function Progress({ className, value, max = 100, ...props }: React.ComponentProps<typeof ProgressPrimitive.Root>) {
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      value={value ?? null}
      max={max}
      className={cn(
        'relative h-2.5 w-full overflow-hidden rounded-full bg-well inset-ring-[1.5px] inset-ring-edge',
        className,
      )}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className="size-full rounded-full bg-ink [transition:translate_var(--time-quick)_var(--ease-out)]"
        style={{ translate: `${((value ?? 0) / max) * 100 - 100}%` }}
      />
    </ProgressPrimitive.Root>
  );
}

export { Progress };
