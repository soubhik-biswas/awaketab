'use client';

import * as React from 'react';
import { cn } from 'cn';
import { XIcon } from 'lucide-react';
import { Dialog as SheetPrimitive } from 'radix-ui';

function Sheet({ ...props }: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />;
}

function SheetTrigger({ ...props }: React.ComponentProps<typeof SheetPrimitive.Trigger>) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />;
}

function SheetClose({ ...props }: React.ComponentProps<typeof SheetPrimitive.Close>) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />;
}

function SheetPortal({ ...props }: React.ComponentProps<typeof SheetPrimitive.Portal>) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />;
}

function SheetOverlay({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Overlay>) {
  return (
    <SheetPrimitive.Overlay
      data-slot="sheet-overlay"
      className={cn(
        'fixed inset-0 z-(--z-panel) bg-scrim duration-(--time-panel) data-[state=closed]:animate-out data-[state=closed]:duration-(--time-quick) data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0',
        className,
      )}
      {...props}
    />
  );
}

function SheetContent({
  className,
  children,
  side = 'right',
  showCloseButton = true,
  closeLabel = 'Close',
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: 'top' | 'right' | 'bottom' | 'left';
  showCloseButton?: boolean;
  closeLabel?: string;
}) {
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        data-side={side}
        className={cn(
          'group/sheet fixed z-(--z-panel) flex flex-col gap-3 overflow-y-auto bg-sheet text-ink shadow-e3 outline-none [--hole:var(--sheet)] duration-(--time-panel) ease-out data-[state=closed]:animate-out data-[state=closed]:duration-(--time-quick) data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0',
          (side === 'right' || side === 'left') &&
            'inset-y-6 w-[440px] max-w-[calc(100%-40px)] rounded-panel px-6 pt-3 pb-6',
          side === 'right' && 'end-6 data-[state=closed]:slide-out-to-right-6 data-[state=open]:slide-in-from-right-6',
          side === 'left' && 'start-6 data-[state=closed]:slide-out-to-left-6 data-[state=open]:slide-in-from-left-6',
          side === 'top' &&
            'inset-x-0 top-0 max-h-[85dvh] rounded-b-sheet px-5 pt-3 pb-6 data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top',
          side === 'bottom' &&
            'inset-x-0 bottom-0 max-h-[85dvh] rounded-t-sheet px-5 pt-3 pb-[max(24px,env(safe-area-inset-bottom))] data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom',
          className,
        )}
        {...props}
      >
        {side === 'bottom' ? (
          <span
            data-slot="sheet-grabber"
            aria-hidden="true"
            className="h-[5px] w-11 shrink-0 self-center rounded-full bg-edge"
          />
        ) : null}
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close
            aria-label={closeLabel}
            className="absolute end-3 top-3 inline-flex size-11 cursor-pointer items-center justify-center rounded-control border-0 bg-transparent text-ink [transition:background-color_var(--time-quick)_var(--ease-out)] hover:bg-ink/9 active:bg-ink/16 group-data-[side=bottom]/sheet:top-6"
          >
            <XIcon className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPortal>
  );
}

function SheetHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="sheet-header"
      className={cn('flex min-h-11 shrink-0 flex-col justify-center gap-1 pe-12', className)}
      {...props}
    />
  );
}

function SheetFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="sheet-footer" className={cn('mt-auto flex flex-col gap-2', className)} {...props} />;
}

function SheetTitle({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn('type-lead leading-tight font-semibold text-ink', className)}
      {...props}
    />
  );
}

function SheetDescription({ className, ...props }: React.ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn('type-small text-ink-2', className)}
      {...props}
    />
  );
}

export { Sheet, SheetTrigger, SheetClose, SheetContent, SheetHeader, SheetFooter, SheetTitle, SheetDescription };
