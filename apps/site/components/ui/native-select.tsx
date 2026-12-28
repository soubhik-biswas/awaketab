import * as React from 'react';
import { cn } from 'cn';
import { ChevronDownIcon } from 'lucide-react';

import { fieldClasses } from '@/components/ui/field-classes';

function NativeSelect({
  className,
  size = 'default',
  ...props
}: Omit<React.ComponentProps<'select'>, 'size'> & { size?: 'sm' | 'default' }) {
  return (
    <div className="group/native-select relative w-fit max-w-full" data-slot="native-select-wrapper">
      <select
        data-slot="native-select"
        data-size={size}
        className={cn(
          fieldClasses,
          'h-14 cursor-pointer appearance-none truncate pe-11 aria-invalid:pe-11 data-[size=sm]:h-11',
          className,
        )}
        {...props}
      />
      <ChevronDownIcon
        className="pointer-events-none absolute end-3.5 top-1/2 size-5 -translate-y-1/2 text-ink select-none group-has-disabled/native-select:text-ink-2"
        strokeWidth={1.75}
        aria-hidden="true"
        data-slot="native-select-icon"
      />
    </div>
  );
}

function NativeSelectOption({ className, ...props }: React.ComponentProps<'option'>) {
  return (
    <option data-slot="native-select-option" className={cn('bg-[Canvas] text-[CanvasText]', className)} {...props} />
  );
}

function NativeSelectOptGroup({ className, ...props }: React.ComponentProps<'optgroup'>) {
  return (
    <optgroup
      data-slot="native-select-optgroup"
      className={cn('bg-[Canvas] text-[CanvasText]', className)}
      {...props}
    />
  );
}

export { NativeSelect, NativeSelectOptGroup, NativeSelectOption };
