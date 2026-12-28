'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { Toggle as TogglePrimitive } from 'radix-ui';

const CHIP =
  'min-h-11 rounded-control border-[1.5px] border-edge bg-transparent px-4 type-small font-medium leading-tight disabled:border-dashed data-[state=on]:border-ink';

const toggleVariants = cva(
  "relative inline-flex cursor-pointer items-center justify-center gap-2 text-center whitespace-nowrap text-ink select-none [transition:background-color_var(--time-quick)_var(--ease-out),border-color_var(--time-quick)_var(--ease-out),color_var(--time-quick)_var(--ease-out)] hover:bg-ink/9 active:bg-ink/16 disabled:cursor-not-allowed disabled:bg-transparent disabled:text-ink-2 data-[state=on]:bg-ink data-[state=on]:text-on-ink disabled:data-[state=on]:bg-transparent disabled:data-[state=on]:text-ink-2 [&_.lucide]:[stroke-width:1.75] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        chip: CHIP,
        default: CHIP,
        outline: CHIP,
        segment:
          'min-h-11 min-w-0 flex-auto rounded-key px-4.5 type-body font-medium leading-tight group-data-[marker=on]/toggle-group:data-[state=on]:bg-transparent disabled:line-through data-[state=on]:font-semibold data-text:after:font-semibold',
      },
      size: {
        default: '',
        sm: '',
        lg: 'min-h-14',
      },
    },
    compoundVariants: [{ variant: 'segment', size: 'sm', className: 'px-[11px]' }],
    defaultVariants: {
      variant: 'chip',
      size: 'default',
    },
  },
);

function Toggle({
  className,
  variant,
  size,
  ...props
}: React.ComponentProps<typeof TogglePrimitive.Root> & VariantProps<typeof toggleVariants>) {
  return (
    <TogglePrimitive.Root data-slot="toggle" className={cn(toggleVariants({ variant, size, className }))} {...props} />
  );
}

export { Toggle, toggleVariants };
