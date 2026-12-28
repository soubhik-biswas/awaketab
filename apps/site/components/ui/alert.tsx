import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { XIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';

const alertVariants = cva(
  'grid w-full grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-y-1 rounded-panel bg-sheet py-3.5 ps-5 pe-3.5 text-start text-ink shadow-e2 [--hole:var(--sheet)] [&>svg]:me-4 [&>svg]:size-6 [&>svg]:shrink-0 [&>svg.lucide]:[stroke-width:1.75]',
  {
    variants: {
      variant: {
        default: '',
        info: '[&>svg]:text-info',
        success: '',
        awake: '[&>svg]:text-awake',
        paused: '[&>svg]:text-paused',
        blocked: '[&>svg]:text-blocked',
        refused: '[&>svg]:text-blocked',
        destructive: '[&>svg]:text-blocked',
        ended: '[&>svg]:text-edge',
      },
      layout: {
        row: 'max-[600px]:*:data-[slot=alert-action]:col-span-full max-[600px]:*:data-[slot=alert-action]:col-start-1 max-[600px]:*:data-[slot=alert-action]:row-start-3 max-[600px]:*:data-[slot=alert-action]:ms-0 max-[600px]:*:data-[slot=alert-action]:mt-2',
        stack:
          '*:data-[slot=alert-action]:col-span-full *:data-[slot=alert-action]:col-start-1 *:data-[slot=alert-action]:row-start-3 *:data-[slot=alert-action]:ms-0 *:data-[slot=alert-action]:mt-2',
      },
    },
    defaultVariants: {
      variant: 'default',
      layout: 'row',
    },
  },
);

const URGENT = ['blocked', 'refused', 'destructive'];

// One message: a sign or icon, the words, one action and, when it may be put away, Close. "row" puts the action under
// the words on a phone; "stack" always does, for narrow places such as a panel.
function Alert({
  className,
  variant,
  layout,
  role,
  ...props
}: React.ComponentProps<'div'> & VariantProps<typeof alertVariants>) {
  return (
    <div
      data-slot="alert"
      data-variant={variant ?? 'default'}
      role={role ?? (URGENT.includes(variant ?? '') ? 'alert' : 'status')}
      className={cn(alertVariants({ variant, layout }), className)}
      {...props}
    />
  );
}

function AlertTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-title"
      className={cn('col-start-2 min-w-0 type-body leading-[1.4] font-bold', className)}
      {...props}
    />
  );
}

function AlertDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-description"
      className={cn('col-start-2 min-w-0 type-body leading-[1.4] [&_b]:font-bold [&_p]:m-0', className)}
      {...props}
    />
  );
}

function AlertAction({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-action"
      className={cn('col-start-3 row-span-2 row-start-1 ms-4 flex flex-wrap gap-2 max-[600px]:*:flex-auto', className)}
      {...props}
    />
  );
}

function AlertClose({ label, className, ...props }: React.ComponentProps<typeof Button> & { label: string }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      data-slot="alert-close"
      aria-label={label}
      className={cn('col-start-4 row-start-1 ms-1 self-start', className)}
      {...props}
    >
      <XIcon aria-hidden="true" />
    </Button>
  );
}

export { Alert, AlertTitle, AlertDescription, AlertAction, AlertClose, alertVariants };
