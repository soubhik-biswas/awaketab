'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { Tabs as TabsPrimitive } from 'radix-ui';

import { heavyCopy, HEAVY_COPY, Marker } from '@/components/ui/marker';

function Tabs({ className, orientation = 'horizontal', ...props }: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      orientation={orientation}
      className={cn('group/tabs flex gap-4 data-[orientation=horizontal]:flex-col', className)}
      {...props}
    />
  );
}

const LINE = '-mx-1.5 gap-6 overflow-x-auto px-1.5 [scrollbar-width:none] shadow-[inset_0_-1.5px_0_var(--line)]';

const tabsListVariants = cva(
  'group/tabs-list relative isolate flex max-w-full items-center text-ink group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col group-data-[orientation=vertical]/tabs:items-stretch',
  {
    variants: {
      variant: {
        default: LINE,
        line: LINE,
        segmented: 'gap-0.5 rounded-control bg-well p-1 inset-ring-[1.5px] inset-ring-edge',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

function TabsList({
  className,
  variant = 'default',
  children,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> & VariantProps<typeof tabsListVariants>) {
  const segmented = variant === 'segmented';
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={segmented ? 'segmented' : 'line'}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    >
      <Marker className={segmented ? '-z-1 rounded-key bg-ink' : 'border-b-4 border-ink'} />
      {children}
    </TabsPrimitive.List>
  );
}

function TabsTrigger({ className, children, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 border-0 bg-transparent type-body leading-tight font-medium whitespace-nowrap text-ink [transition:background-color_var(--time-quick)_var(--ease-out),color_var(--time-quick)_var(--ease-out),box-shadow_var(--time-quick)_var(--ease-out)] disabled:cursor-not-allowed disabled:text-ink-2 [&_.lucide]:[stroke-width:1.75] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
        HEAVY_COPY,
        'group-data-[variant=line]/tabs-list:min-h-12 group-data-[variant=line]/tabs-list:min-w-11 group-data-[variant=line]/tabs-list:px-0 group-data-[variant=line]/tabs-list:outline-none group-data-[variant=line]/tabs-list:before:absolute group-data-[variant=line]/tabs-list:before:-inset-x-1.5 group-data-[variant=line]/tabs-list:before:inset-y-1 group-data-[variant=line]/tabs-list:before:rounded-key group-data-[variant=line]/tabs-list:focus-visible:before:border-3 group-data-[variant=line]/tabs-list:focus-visible:before:border-ring group-data-[variant=line]/tabs-list:hover:shadow-[inset_0_-3px_0_var(--edge)] group-data-[variant=line]/tabs-list:disabled:shadow-none group-data-[variant=line]/tabs-list:data-text:after:font-bold group-data-[variant=line]/tabs-list:data-[state=active]:font-bold group-data-[variant=line]/tabs-list:data-[state=active]:shadow-[inset_0_-4px_0_var(--ink)] group-data-[variant=line]/tabs-list:group-data-[marker=on]/tabs-list:data-[state=active]:shadow-none',
        'group-data-[variant=segmented]/tabs-list:min-h-11 group-data-[variant=segmented]/tabs-list:min-w-0 group-data-[variant=segmented]/tabs-list:flex-auto group-data-[variant=segmented]/tabs-list:rounded-key group-data-[variant=segmented]/tabs-list:px-3 group-data-[variant=segmented]/tabs-list:hover:bg-ink/9 group-data-[variant=segmented]/tabs-list:disabled:line-through group-data-[variant=segmented]/tabs-list:data-text:after:font-semibold group-data-[variant=segmented]/tabs-list:data-[state=active]:bg-ink group-data-[variant=segmented]/tabs-list:data-[state=active]:font-semibold group-data-[variant=segmented]/tabs-list:data-[state=active]:text-on-ink group-data-[variant=segmented]/tabs-list:group-data-[marker=on]/tabs-list:data-[state=active]:bg-transparent',
        className,
      )}
      {...heavyCopy(children)}
      {...props}
    >
      {children}
    </TabsPrimitive.Trigger>
  );
}

function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content data-slot="tabs-content" className={cn('min-w-0 flex-1', className)} {...props} />;
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants };
