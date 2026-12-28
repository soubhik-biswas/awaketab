import * as React from 'react';
import { cn } from 'cn';

import { Sign } from '@/components/daylight/sign';
import type { TWakeState } from '@/lib/wake';

export type TStatusState = TWakeState | 'awake';

export interface IStatusPillProps extends Omit<React.ComponentProps<'span'>, 'children'> {
  state: TStatusState;
  label: string;
  live?: boolean;
}

// The state's sign and its exact words. The sign carries the colour, the words stay in ink.
export function StatusPill({ state, label, live = false, className, ...props }: IStatusPillProps) {
  const key = state === 'awake' ? 'running' : state;
  return (
    <span
      data-slot="status-pill"
      data-state={key}
      role={live ? 'status' : undefined}
      className={cn(
        'inline-flex max-w-full items-start gap-[.5em] type-body leading-tight font-semibold text-ink',
        className,
      )}
      {...props}
    >
      <Sign state={key} className="mt-[.05em]" />
      <span className="min-w-0">{label}</span>
    </span>
  );
}
