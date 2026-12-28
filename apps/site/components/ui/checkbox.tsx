'use client';

import * as React from 'react';
import { cn } from 'cn';
import { CheckIcon, MinusIcon } from 'lucide-react';
import { Checkbox as CheckboxPrimitive } from 'radix-ui';

function Checkbox({ className, ...props }: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        'peer group/checkbox relative inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-key border-2 border-edge bg-sheet p-0 text-on-ink [transition:background-color_var(--time-quick)_var(--ease-out),border-color_var(--time-quick)_var(--ease-out)] after:absolute after:-inset-3 hover:border-ink disabled:cursor-not-allowed disabled:border-dashed disabled:border-edge disabled:bg-transparent aria-invalid:border-blocked data-[state=checked]:border-ink data-[state=checked]:bg-ink data-[state=indeterminate]:border-ink data-[state=indeterminate]:bg-ink disabled:data-[state=checked]:border-edge disabled:data-[state=checked]:bg-transparent disabled:data-[state=checked]:text-ink-2',
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator data-slot="checkbox-indicator" className="grid place-content-center text-current">
        <CheckIcon
          aria-hidden="true"
          className="size-4 group-data-[state=indeterminate]/checkbox:hidden"
          strokeWidth={3}
        />
        <MinusIcon
          aria-hidden="true"
          className="hidden size-4 group-data-[state=indeterminate]/checkbox:block"
          strokeWidth={3}
        />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
