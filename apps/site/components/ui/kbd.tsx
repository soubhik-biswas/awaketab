import * as React from 'react';
import { cn } from 'cn';

function Kbd({ className, ...props }: React.ComponentProps<'kbd'>) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        "pointer-events-none inline-flex h-[26px] w-fit min-w-[26px] shrink-0 items-center justify-center gap-1 rounded-key border-[1.5px] border-edge px-[7px] font-sans type-caption leading-none whitespace-nowrap text-inherit select-none in-data-[slot=tooltip-content]:border-current [&_svg:not([class*='size-'])]:size-3.5",
        className,
      )}
      {...props}
    />
  );
}

function KbdGroup({ className, ...props }: React.ComponentProps<'span'>) {
  return <span data-slot="kbd-group" className={cn('inline-flex items-center gap-1', className)} {...props} />;
}

export { Kbd, KbdGroup };
