'use client';

import * as React from 'react';
import { cn } from 'cn';
import { RadioGroup as RadioGroupPrimitive } from 'radix-ui';

function RadioGroup({ className, ...props }: React.ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return <RadioGroupPrimitive.Root data-slot="radio-group" className={cn('grid gap-1', className)} {...props} />;
}

function RadioGroupItem({ className, ...props }: React.ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return (
    <RadioGroupPrimitive.Item
      data-slot="radio-group-item"
      className={cn(
        'group/radio relative inline-flex aspect-square size-6 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-edge bg-sheet p-0 [transition:background-color_var(--time-quick)_var(--ease-out),border-color_var(--time-quick)_var(--ease-out)] after:absolute after:-inset-3 hover:border-ink disabled:cursor-not-allowed disabled:border-dashed disabled:border-edge disabled:bg-transparent aria-invalid:border-blocked data-[state=checked]:border-ink data-[state=checked]:bg-ink disabled:data-[state=checked]:border-edge disabled:data-[state=checked]:bg-transparent',
        className,
      )}
      {...props}
    >
      <RadioGroupPrimitive.Indicator
        data-slot="radio-group-indicator"
        className="block size-2.5 rounded-full bg-on-ink group-disabled/radio:bg-ink-2"
      />
    </RadioGroupPrimitive.Item>
  );
}

export { RadioGroup, RadioGroupItem };
