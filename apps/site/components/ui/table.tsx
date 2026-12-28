import * as React from 'react';
import { cn } from 'cn';

// The box scrolls sideways when the table is wider than it, so it takes focus and needs a name.
function Table({
  className,
  label,
  labelledBy,
  ...props
}: React.ComponentProps<'table'> & { label?: string; labelledBy?: string }) {
  return (
    <div
      data-slot="table-container"
      tabIndex={0}
      role={label || labelledBy ? 'region' : undefined}
      aria-label={label}
      aria-labelledby={labelledBy}
      className="relative w-full overflow-x-auto"
    >
      <table
        data-slot="table"
        className={cn('w-full border-separate border-spacing-0 text-start type-small text-ink', className)}
        {...props}
      />
    </div>
  );
}

function TableHeader({ className, ...props }: React.ComponentProps<'thead'>) {
  return (
    <thead
      data-slot="table-header"
      className={cn('[&_th]:border-b-2 [&_th]:border-ink [&_th]:font-semibold', className)}
      {...props}
    />
  );
}

function TableBody({ className, ...props }: React.ComponentProps<'tbody'>) {
  return (
    <tbody
      data-slot="table-body"
      className={cn('[&_td]:border-b [&_td]:border-line [&_th]:border-b [&_th]:border-line', className)}
      {...props}
    />
  );
}

function TableFooter({ className, ...props }: React.ComponentProps<'tfoot'>) {
  return <tfoot data-slot="table-footer" className={cn('font-semibold', className)} {...props} />;
}

function TableRow({ className, ...props }: React.ComponentProps<'tr'>) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        'max-[600px]:*:first:sticky max-[600px]:*:first:start-0 max-[600px]:*:first:z-1 max-[600px]:*:first:max-w-[44vw] max-[600px]:*:first:bg-sheet',
        className,
      )}
      {...props}
    />
  );
}

const CELL = 'py-3 pe-4 ps-0 text-start align-top';

function TableHead({ className, ...props }: React.ComponentProps<'th'>) {
  return <th data-slot="table-head" scope="col" className={cn(CELL, 'font-semibold', className)} {...props} />;
}

function TableCell({ className, ...props }: React.ComponentProps<'td'>) {
  return <td data-slot="table-cell" className={cn(CELL, className)} {...props} />;
}

function TableCaption({ className, ...props }: React.ComponentProps<'caption'>) {
  return (
    <caption
      data-slot="table-caption"
      className={cn('mt-3 caption-bottom text-start type-small text-ink-2', className)}
      {...props}
    />
  );
}

export { Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption };
