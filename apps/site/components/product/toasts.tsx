'use client';

import * as React from 'react';
import { XIcon } from 'lucide-react';
import { toast } from 'sonner';

import { toastActionClasses } from '@/components/ui/sonner';

type TToastTone = 'success' | 'warning' | 'error' | 'ended' | 'info';

export interface IProductToastOptions {
  id?: string | number;
  tone: TToastTone;
  title: React.ReactNode;
  description?: React.ReactNode;
  actionLabel?: React.ReactNode;
  onAction?: () => void;
  duration?: number;
  dismissLabel?: string;
  // Off when the page announces the same moment itself, so a screen reader hears it once.
  live?: boolean;
}

const TOAST_DURATION = 5000;

interface IProductToastProps extends Omit<IProductToastOptions, 'id'> {
  toastId: string | number;
}

// Sonner's own timer does not pause on keyboard focus, so each message keeps its own pausable timer.
function useDismissTimer(toastId: string | number, duration: number) {
  const remaining = React.useRef(duration);
  const started = React.useRef(0);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const paused = React.useRef(0);

  const stop = React.useCallback(() => {
    if (timer.current === undefined) return;
    clearTimeout(timer.current);
    timer.current = undefined;
    remaining.current -= Date.now() - started.current;
  }, []);

  const start = React.useCallback(() => {
    if (!Number.isFinite(duration) || timer.current !== undefined || paused.current > 0) return;
    started.current = Date.now();
    timer.current = setTimeout(() => toast.dismiss(toastId), Math.max(0, remaining.current));
  }, [duration, toastId]);

  React.useEffect(() => {
    start();
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      stop();
    };
  }, [start, stop]);

  const hold = React.useCallback(() => {
    paused.current += 1;
    stop();
  }, [stop]);
  const release = React.useCallback(() => {
    paused.current = Math.max(0, paused.current - 1);
    start();
  }, [start]);
  return { hold, release };
}

function ProductToast({
  toastId,
  tone,
  title,
  description,
  actionLabel,
  onAction,
  duration = TOAST_DURATION,
  dismissLabel = 'Dismiss',
  live = true,
}: IProductToastProps) {
  const { hold, release } = useDismissTimer(toastId, duration);
  return (
    <div
      role={live ? (tone === 'error' ? 'alert' : 'status') : undefined}
      data-slot="product-toast"
      data-tone={tone}
      onPointerEnter={hold}
      onPointerLeave={release}
      onFocus={hold}
      onBlur={release}
      className="flex min-h-11 w-full items-center gap-2"
    >
      <span className="min-w-0 flex-1 py-2 pe-3">
        <span className="font-semibold">{title}</span>
        {description ? <span className="block">{description}</span> : null}
      </span>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={() => {
            onAction();
            toast.dismiss(toastId);
          }}
          className={toastActionClasses}
        >
          {actionLabel}
        </button>
      ) : null}
      {Number.isFinite(duration) ? null : (
        <button
          type="button"
          onClick={() => toast.dismiss(toastId)}
          aria-label={dismissLabel}
          className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-key border-0 bg-transparent p-0 text-on-ink [transition:background-color_var(--time-quick)_var(--ease-out)] hover:bg-on-ink/16 focus-visible:-outline-offset-4 focus-visible:outline-on-ink"
        >
          <XIcon className="size-5" strokeWidth={1.75} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

let shown = 0;

// One short message at a time: a new one takes the old one's place and starts its own 5 seconds.
export function showToast({ id = 'message', duration, ...options }: IProductToastOptions): string | number {
  const life = duration ?? (options.tone === 'error' ? Infinity : TOAST_DURATION);
  shown += 1;
  const key = shown;
  return toast.custom((toastId) => <ProductToast key={key} toastId={toastId} duration={life} {...options} />, {
    id,
    duration: Infinity,
    unstyled: true,
  });
}
