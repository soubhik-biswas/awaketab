'use client';

import * as React from 'react';
import { type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { ToggleGroup as ToggleGroupPrimitive } from 'radix-ui';

import { heavyCopy, HEAVY_COPY, Marker } from '@/components/ui/marker';
import { toggleVariants } from '@/components/ui/toggle';

interface IToggleGroupContext extends VariantProps<typeof toggleVariants> {
  single: boolean;
}

const ToggleGroupContext = React.createContext<IToggleGroupContext>({
  size: 'default',
  variant: 'chip',
  single: true,
});

const MOVES = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];

function ToggleGroup({
  className,
  variant = 'chip',
  size = 'default',
  spacing = 2,
  children,
  onKeyDown,
  onFocus,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Root> &
  VariantProps<typeof toggleVariants> & {
    spacing?: number;
  }) {
  const single = props.type === 'single';
  const segment = variant === 'segment';
  const moving = React.useRef(false);

  return (
    <ToggleGroupPrimitive.Root
      data-slot="toggle-group"
      data-variant={variant}
      data-size={size}
      role={single ? 'radiogroup' : 'group'}
      style={segment ? undefined : ({ '--gap': spacing } as React.CSSProperties)}
      className={cn(
        'group/toggle-group relative isolate flex w-fit max-w-full items-center',
        segment
          ? 'gap-0.5 rounded-control bg-well p-1 inset-ring-[1.5px] inset-ring-edge'
          : 'flex-wrap gap-[--spacing(var(--gap))]',
        className,
      )}
      onKeyDown={(event) => {
        moving.current = MOVES.includes(event.key);
        onKeyDown?.(event);
      }}
      onFocus={(event) => {
        onFocus?.(event);
        // One choice behaves like radio buttons: the arrow keys choose as they move.
        const item = event.target;
        if (single && moving.current && item.dataset.state === 'off') item.click();
        moving.current = false;
      }}
      {...props}
    >
      <ToggleGroupContext.Provider value={{ variant, size, single }}>
        {segment ? <Marker className="-z-1 rounded-key bg-ink" /> : null}
        {children}
      </ToggleGroupContext.Provider>
    </ToggleGroupPrimitive.Root>
  );
}

function ToggleGroupItem({
  className,
  children,
  variant,
  size,
  onClick,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Item> & VariantProps<typeof toggleVariants>) {
  const context = React.useContext(ToggleGroupContext);
  const look = context.variant ?? variant;
  const segment = look === 'segment';

  return (
    <ToggleGroupPrimitive.Item
      data-slot="toggle-group-item"
      data-variant={look}
      data-size={context.size ?? size}
      className={cn(
        toggleVariants({ variant: look, size: context.size ?? size }),
        segment && HEAVY_COPY,
        'focus-visible:z-1',
        className,
      )}
      onClick={(event) => {
        onClick?.(event);
        // Pressing the chosen one again keeps it chosen.
        if (context.single && event.currentTarget.dataset.state === 'on') event.preventDefault();
      }}
      {...(segment ? heavyCopy(children) : {})}
      {...props}
    >
      {children}
    </ToggleGroupPrimitive.Item>
  );
}

export { ToggleGroup, ToggleGroupItem };
