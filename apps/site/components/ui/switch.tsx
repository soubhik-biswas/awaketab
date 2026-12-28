'use client';

import * as React from 'react';
import { cn } from 'cn';
import { CheckIcon } from 'lucide-react';
import { Switch as SwitchPrimitive } from 'radix-ui';

function Switch({
  className,
  size = 'default',
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & {
  size?: 'sm' | 'default';
}) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        'peer group/switch relative inline-flex h-8 w-13 shrink-0 cursor-pointer items-center rounded-full border-2 border-edge bg-well p-0 [transition:background-color_var(--time-quick)_var(--ease-out),border-color_var(--time-quick)_var(--ease-out)] after:absolute after:-inset-x-0.5 after:-inset-y-2 hover:border-ink disabled:cursor-not-allowed disabled:border-dashed disabled:border-edge disabled:bg-transparent data-[state=checked]:border-ink data-[state=checked]:bg-ink disabled:data-[state=checked]:border-edge disabled:data-[state=checked]:bg-transparent',
        className,
      )}
      {...props}
    >
      <CheckIcon
        aria-hidden="true"
        strokeWidth={3}
        className="absolute start-1.5 size-4 text-on-ink opacity-0 [transition:opacity_var(--time-quick)_var(--ease-out)] group-disabled/switch:text-ink-2 group-data-[state=checked]/switch:opacity-100"
      />
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none absolute start-1 block size-5 rounded-full bg-edge [transition:translate_var(--time-quick)_var(--ease-out),background-color_var(--time-quick)_var(--ease-out)] data-[state=checked]:translate-x-5 data-[state=checked]:bg-on-ink data-[disabled]:data-[state=checked]:bg-edge"
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
