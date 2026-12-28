import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { Slot } from 'radix-ui';

import { ButtonBusy } from '@/components/ui/button-busy';

const SHEET =
  'border-edge bg-sheet px-4 text-ink hover:bg-well active:border-ink active:bg-well aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-on-ink';
const MAIN =
  'border-action-edge bg-action px-4 text-on-action shadow-e2 hover:bg-action-hover active:bg-action-press active:shadow-e1';

const SMALL = 'min-h-11 py-1.5 type-body font-semibold';
const MEDIUM = 'min-h-14 px-6 py-2 type-body font-semibold';
const LARGE = 'min-h-18 px-[34px] py-2 type-lead font-semibold max-[600px]:px-4';

const buttonVariants = cva(
  "relative inline-flex max-w-full shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-control border-[1.5px] text-center leading-[1.15] whitespace-nowrap no-underline select-none [transition:background-color_var(--time-quick)_var(--ease-out),border-color_var(--time-quick)_var(--ease-out),color_var(--time-quick)_var(--ease-out),box-shadow_var(--time-quick)_var(--ease-out),translate_var(--time-press)_var(--ease-out)] disabled:cursor-not-allowed aria-disabled:cursor-not-allowed aria-busy:cursor-progress max-[600px]:text-balance max-[600px]:whitespace-normal motion-safe:not-disabled:not-aria-disabled:not-aria-busy:active:-translate-x-px motion-safe:not-disabled:not-aria-disabled:not-aria-busy:active:translate-y-px [&_.lucide]:[stroke-width:1.75] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5 [&_svg:not([class*='size-']).fill-current]:size-4.5",
  {
    variants: {
      variant: {
        default: MAIN,
        lamp: MAIN,
        secondary: SHEET,
        outline: SHEET,
        ghost:
          'border-transparent bg-transparent px-3 text-ink hover:bg-ink/9 active:bg-ink/16 aria-expanded:bg-ink aria-expanded:text-on-ink aria-pressed:bg-ink aria-pressed:text-on-ink',
        destructive:
          'border-blocked bg-sheet px-4 text-ink hover:bg-well active:border-ink active:bg-well not-disabled:not-aria-disabled:[&_svg]:text-blocked',
        link: 'border-transparent bg-transparent px-0 text-ink underline decoration-[1.5px] underline-offset-4 hover:decoration-[3px]',
      },
      size: {
        default: SMALL,
        xs: SMALL,
        sm: SMALL,
        md: MEDIUM,
        stage: MEDIUM,
        lg: LARGE,
        xl: LARGE,
        cta: LARGE,
        icon: 'size-11 p-0',
        'icon-xs': 'size-11 p-0',
        'icon-sm': 'size-11 p-0',
        'icon-lg': 'size-14 p-0',
      },
    },
    compoundVariants: [
      { variant: ['ghost', 'link'], className: 'font-medium' },
      { variant: 'link', className: 'px-0' },
      {
        variant: ['default', 'lamp', 'secondary', 'outline', 'ghost', 'destructive'],
        className:
          'disabled:border-dashed disabled:border-edge disabled:bg-transparent disabled:text-ink-2 disabled:shadow-none aria-disabled:border-dashed aria-disabled:border-edge aria-disabled:bg-transparent aria-disabled:text-ink-2 aria-disabled:shadow-none',
      },
      { variant: 'link', className: 'disabled:text-ink-2 disabled:no-underline aria-disabled:text-ink-2' },
    ],
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

// While the button works it keeps focus and its name, and a second press does nothing.
const ignorePress = (event: React.MouseEvent) => event.preventDefault();

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  loading,
  children,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    loading?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : 'button';
  const busy = loading === true && !asChild;

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
      {...(busy ? { 'aria-busy': true, onClick: ignorePress } : {})}
    >
      {asChild || loading === undefined ? (
        children
      ) : (
        <>
          <ButtonBusy loading={loading} />
          {busy ? (
            <span
              className={
                size?.startsWith('icon')
                  ? 'sr-only'
                  : 'inline-flex items-center gap-2.5 duration-(--time-quick) animate-in fade-in-0 [&_svg]:hidden'
              }
            >
              {children}
            </span>
          ) : (
            children
          )}
        </>
      )}
    </Comp>
  );
}

export { Button, buttonVariants };
