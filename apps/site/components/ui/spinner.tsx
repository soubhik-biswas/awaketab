import * as React from 'react';
import { cn } from 'cn';

// A turning ring. With reduced motion it stands still and is dotted, so it never looks like a broken circle.
function Spinner({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      aria-hidden="true"
      data-slot="spinner"
      data-spinner=""
      className={cn(
        'inline-block size-5 shrink-0 animate-spinner rounded-full border-[2.5px] border-current border-e-transparent motion-reduce:border-dotted motion-reduce:border-e-current',
        className,
      )}
      {...props}
    />
  );
}

export { Spinner };
