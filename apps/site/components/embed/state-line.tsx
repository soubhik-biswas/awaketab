import { Fragment } from 'react';
import { Sign } from '@/components/daylight/sign';
import { cn } from '@/lib/utils';
import type { TWakeState } from '@/lib/wake';

export interface IStateLineProps {
  state: TWakeState;
  text: string;
  className?: string;
}

// The sign and the status words, sized by the class it is given. Long words break at the middle dot first.
export function StateLine({ state, text, className }: IStateLineProps) {
  const parts = text.split(' · ');
  const role = state === 'blocked' ? 'alert' : 'status';
  return (
    <p key={role} role={role} className={cn('m-0 flex items-center gap-[.5em] font-semibold text-ink', className)}>
      <Sign state={state} />
      <span className="min-w-0 text-balance wrap-anywhere">
        {parts.map((part, i) => (
          <Fragment key={i}>
            <span className="inline-block">{i < parts.length - 1 ? `${part} ·` : part}</span>
            {i < parts.length - 1 ? ' ' : null}
          </Fragment>
        ))}
      </span>
    </p>
  );
}
