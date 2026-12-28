import * as React from 'react';
import { cn } from 'cn';

function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      aria-hidden="true"
      data-slot="skeleton"
      className={cn(
        'block animate-shimmer rounded-key bg-ink/11 bg-[linear-gradient(100deg,transparent_40%,color-mix(in_srgb,var(--ink)_9%,transparent)_50%,transparent_60%)] bg-[length:300%_100%] bg-no-repeat [animation-duration:2.4s]! [animation-timing-function:linear]!',
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
