'use client';

import * as React from 'react';
import { cn } from 'cn';

import { fieldClasses } from '@/components/ui/field-classes';

const selectAll = (event: React.FocusEvent<HTMLInputElement>) => event.currentTarget.select();

function Input({ className, type, onFocus, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        fieldClasses,
        'h-14 file:me-3 file:inline-flex file:h-full file:border-0 file:bg-transparent file:font-semibold file:text-ink',
        className,
      )}
      onFocus={onFocus ?? (props.readOnly ? selectAll : undefined)}
      {...props}
    />
  );
}

export { Input };
