'use client';

import * as React from 'react';
import { cn } from 'cn';
import { Drawer as DrawerPrimitive } from 'vaul';

function Drawer({ ...props }: React.ComponentProps<typeof DrawerPrimitive.Root>) {
  return <DrawerPrimitive.Root data-slot="drawer" {...props} />;
}

function DrawerTrigger({ ...props }: React.ComponentProps<typeof DrawerPrimitive.Trigger>) {
  return <DrawerPrimitive.Trigger data-slot="drawer-trigger" {...props} />;
}

function DrawerPortal({ ...props }: React.ComponentProps<typeof DrawerPrimitive.Portal>) {
  return <DrawerPrimitive.Portal data-slot="drawer-portal" {...props} />;
}

function DrawerClose({ ...props }: React.ComponentProps<typeof DrawerPrimitive.Close>) {
  return <DrawerPrimitive.Close data-slot="drawer-close" {...props} />;
}

function DrawerOverlay({ className, ...props }: React.ComponentProps<typeof DrawerPrimitive.Overlay>) {
  return (
    <DrawerPrimitive.Overlay
      data-slot="drawer-overlay"
      className={cn(
        'fixed inset-0 z-(--z-dialog) bg-scrim duration-(--time-panel) data-[state=closed]:animate-out data-[state=closed]:duration-(--time-quick) data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0',
        className,
      )}
      {...props}
    />
  );
}

function DrawerContent({ className, children, ...props }: React.ComponentProps<typeof DrawerPrimitive.Content>) {
  return (
    <DrawerPortal data-slot="drawer-portal">
      <DrawerOverlay />
      <DrawerPrimitive.Content
        data-slot="drawer-content"
        className={cn(
          'group/drawer-content fixed z-(--z-dialog) flex h-auto flex-col gap-3 bg-sheet text-ink shadow-e3 outline-none [--hole:var(--sheet)] motion-safe:[animation-duration:var(--time-panel)]! motion-safe:data-[state=closed]:[animation-duration:var(--time-quick)]!',
          'data-[vaul-drawer-direction=top]:inset-x-0 data-[vaul-drawer-direction=top]:top-0 data-[vaul-drawer-direction=top]:max-h-[85dvh] data-[vaul-drawer-direction=top]:rounded-b-sheet data-[vaul-drawer-direction=top]:px-5 data-[vaul-drawer-direction=top]:pb-6',
          'data-[vaul-drawer-direction=bottom]:inset-x-0 data-[vaul-drawer-direction=bottom]:bottom-0 data-[vaul-drawer-direction=bottom]:max-h-[85dvh] data-[vaul-drawer-direction=bottom]:rounded-t-sheet data-[vaul-drawer-direction=bottom]:px-5 data-[vaul-drawer-direction=bottom]:pt-3 data-[vaul-drawer-direction=bottom]:pb-[max(24px,env(safe-area-inset-bottom))]',
          'data-[vaul-drawer-direction=right]:inset-y-6 data-[vaul-drawer-direction=right]:right-6 data-[vaul-drawer-direction=right]:w-[440px] data-[vaul-drawer-direction=right]:max-w-[calc(100%-40px)] data-[vaul-drawer-direction=right]:rounded-panel data-[vaul-drawer-direction=right]:px-6 data-[vaul-drawer-direction=right]:py-6',
          'data-[vaul-drawer-direction=left]:inset-y-6 data-[vaul-drawer-direction=left]:left-6 data-[vaul-drawer-direction=left]:w-[440px] data-[vaul-drawer-direction=left]:max-w-[calc(100%-40px)] data-[vaul-drawer-direction=left]:rounded-panel data-[vaul-drawer-direction=left]:px-6 data-[vaul-drawer-direction=left]:py-6',
          className,
        )}
        {...props}
      >
        <div
          aria-hidden="true"
          className="hidden h-[5px] w-11 shrink-0 self-center rounded-full bg-edge group-data-[vaul-drawer-direction=bottom]/drawer-content:block"
        />
        {children}
      </DrawerPrimitive.Content>
    </DrawerPortal>
  );
}

function DrawerHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="drawer-header"
      className={cn('flex min-h-11 shrink-0 flex-col justify-center gap-1 text-start', className)}
      {...props}
    />
  );
}

function DrawerFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="drawer-footer" className={cn('mt-auto flex flex-col gap-2', className)} {...props} />;
}

function DrawerTitle({ className, ...props }: React.ComponentProps<typeof DrawerPrimitive.Title>) {
  return (
    <DrawerPrimitive.Title
      data-slot="drawer-title"
      className={cn('type-lead leading-tight font-semibold text-ink', className)}
      {...props}
    />
  );
}

function DrawerDescription({ className, ...props }: React.ComponentProps<typeof DrawerPrimitive.Description>) {
  return (
    <DrawerPrimitive.Description
      data-slot="drawer-description"
      className={cn('type-small text-ink-2', className)}
      {...props}
    />
  );
}

export {
  Drawer,
  DrawerPortal,
  DrawerOverlay,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
  DrawerTitle,
  DrawerDescription,
};
