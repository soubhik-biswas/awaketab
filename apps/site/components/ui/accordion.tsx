'use client';

import * as React from 'react';
import { cn } from 'cn';
import { MinusIcon, PlusIcon } from 'lucide-react';
import { Accordion as AccordionPrimitive } from 'radix-ui';

function Accordion({ ...props }: React.ComponentProps<typeof AccordionPrimitive.Root>) {
  return <AccordionPrimitive.Root data-slot="accordion" {...props} />;
}

function AccordionItem({ className, ...props }: React.ComponentProps<typeof AccordionPrimitive.Item>) {
  return (
    <AccordionPrimitive.Item data-slot="accordion-item" className={cn('border-t border-line', className)} {...props} />
  );
}

function AccordionTrigger({ className, children, ...props }: React.ComponentProps<typeof AccordionPrimitive.Trigger>) {
  return (
    <AccordionPrimitive.Header className="m-0 flex">
      <AccordionPrimitive.Trigger
        data-slot="accordion-trigger"
        className={cn(
          'group/accordion-trigger flex min-h-15 flex-1 cursor-pointer items-center justify-between gap-4 border-0 bg-transparent px-0 py-3 text-start type-subhead text-ink underline-offset-[5px] hover:underline disabled:cursor-not-allowed disabled:text-ink-2 disabled:no-underline',
          className,
        )}
        {...props}
      >
        {children}
        <PlusIcon
          aria-hidden="true"
          strokeWidth={1.75}
          className="size-5 shrink-0 group-data-[state=open]/accordion-trigger:hidden"
        />
        <MinusIcon
          aria-hidden="true"
          strokeWidth={1.75}
          className="hidden size-5 shrink-0 group-data-[state=open]/accordion-trigger:block"
        />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

function AccordionContent({ className, children, ...props }: React.ComponentProps<typeof AccordionPrimitive.Content>) {
  return (
    <AccordionPrimitive.Content data-slot="accordion-content" className="overflow-hidden" {...props}>
      <div className={cn('max-w-[62ch] pb-4.5 type-body', className)}>{children}</div>
    </AccordionPrimitive.Content>
  );
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
