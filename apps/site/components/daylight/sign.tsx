import type { ReactNode } from 'react';
import type { TWakeState } from '@/lib/wake';
import { cn } from '@/lib/utils';

const TONE: Record<TWakeState, string> = {
  idle: 'text-edge',
  starting: 'text-edge',
  running: 'text-awake',
  fallback: 'text-awake',
  paused: 'text-paused',
  needsyou: 'text-paused',
  blocked: 'text-blocked',
  unsupported: 'text-info',
  ended: 'text-edge',
};

const SHAPE: Record<TWakeState, ReactNode> = {
  idle: <circle cx="12" cy="12" r="8" />,
  starting: <circle cx="12" cy="12" r="8" strokeDasharray="4.2 6" />,
  running: (
    <>
      <circle cx="12" cy="12" r="7" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="10.4" strokeWidth="1.6" opacity=".55" />
    </>
  ),
  fallback: (
    <>
      <rect x="2.5" y="5" width="19" height="14" rx="3.5" fill="currentColor" stroke="none" />
      <path d="M10 9l5 3-5 3z" fill="var(--hole)" stroke="var(--hole)" strokeWidth="1" />
    </>
  ),
  paused: <path d="M8 5v14M16 5v14" strokeWidth="4.5" />,
  needsyou: (
    <path
      d="M21 13v2a7 7 0 0 1-7 7h-1.5a7 7 0 0 1-5.2-2.3L3.6 15.4a1.8 1.8 0 0 1 2.7-2.4L8.2 15V4.6a1.9 1.9 0 0 1 3.8 0V11l6.6 1.1A2.6 2.6 0 0 1 21 14.6z"
      fill="currentColor"
      strokeWidth="1.6"
    />
  ),
  blocked: (
    <>
      <path d="M8 2.5h8L21.5 8v8L16 21.5H8L2.5 16V8z" fill="currentColor" stroke="none" />
      <path d="M8.8 8.8l6.4 6.4M15.2 8.8l-6.4 6.4" stroke="var(--hole)" />
    </>
  ),
  unsupported: (
    <>
      <path d="M12 2.8 21.2 12 12 21.2 2.8 12z" />
      <path d="M12 8.5v4.2M12 15.8v.1" />
    </>
  ),
  ended: <path d="M20.5 14.2A8.6 8.6 0 1 1 9.8 3.5a6.8 6.8 0 0 0 10.7 10.7z" fill="currentColor" strokeWidth="1.6" />,
};

// The state's own shape. It always stands beside the status words, so it has no name of its own.
export function Sign({ state, className }: { state: TWakeState; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('size-[1.15em] flex-none', TONE[state], className)}
    >
      {SHAPE[state]}
    </svg>
  );
}
