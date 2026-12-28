import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { Slot } from 'radix-ui';

const badgeVariants = cva(
  "inline-flex min-h-7 w-fit max-w-full shrink-0 items-center gap-[7px] rounded-key bg-well px-2.5 type-small leading-tight font-semibold whitespace-nowrap text-ink [--hole:var(--well)] dark:inset-ring-[1.5px] dark:inset-ring-line [&>svg]:pointer-events-none [&>svg]:shrink-0 [&>svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: '',
        secondary: '',
        awake: '[&>svg]:text-awake',
        paused: '[&>svg]:text-paused',
        needsyou: '[&>svg]:text-paused',
        blocked: '[&>svg]:text-blocked',
        destructive: '[&>svg]:text-blocked',
        info: '[&>svg]:text-info',
        ended: '[&>svg]:text-edge',
        outline: 'bg-transparent inset-ring-[1.5px] inset-ring-edge dark:inset-ring-edge',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

function Badge({
  className,
  variant = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'span';

  return (
    <Comp data-slot="badge" data-variant={variant} className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
