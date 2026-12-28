'use client';

import * as React from 'react';
import { cn } from 'cn';
import { Label as LabelPrimitive } from 'radix-ui';

function Label({ className, ...props }: React.ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        'flex items-center gap-2 type-small leading-[1.4] font-semibold text-ink select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:text-ink-2 peer-disabled:cursor-not-allowed peer-disabled:text-ink-2',
        className,
      )}
      {...props}
    />
  );
}

export { Label };
