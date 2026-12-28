'use client';

import { memo, useEffect, useMemo, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { Check, Info, type LucideIcon } from 'lucide-react';
import { WindowLight } from '@/components/daylight/window-light';
import { Face, type TFaceId, type TFaceTheme } from '@/components/face';
import { clockTime, type TClockFmt } from '@/lib/tool/clock';
import type { TVibe } from '@/lib/tool/settings';
import { cn } from '@/lib/utils';
import { useGlance } from '../context';

// Every small clock shows 38:12 left at 11:47 AM.
const REMAIN = 2292;
const NOW_SEC = 42_468;
const END_AT = new Date(2026, 0, 1, 0, 0, NOW_SEC + REMAIN).getTime();

export const LEAD = 'm-0 mt-2 mb-4 type-body text-ink-2';

export const TILE_RING =
  'after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:inset-ring after:inset-ring-line after:transition-shadow after:duration-quick after:ease-out';

export interface IPicture {
  theme: TFaceTheme;
  fmt: TClockFmt;
  lamp?: string;
  top?: string;
  end?: string;
}

// What every small clock has in common, in the person's own theme, language and accent.
export function usePicture(): IPicture {
  const g = useGlance();
  const { faceTheme: theme, fmt, lang } = g;
  const lamp = g.pro.studio.lamp || undefined;
  const foreign = lang !== 'en';
  const top = foreign ? g.t('face.left') : undefined;
  const end = foreign ? g.tf('t.end.until', { time: clockTime(END_AT, lang, fmt) }) : undefined;
  return useMemo(() => ({ theme, fmt, lamp, top, end }), [theme, fmt, lamp, top, end]);
}

export const StillFace = memo(function StillFace({
  face,
  size,
  theme,
  fmt,
  lamp,
  top,
  end,
}: IPicture & { face: TFaceId; size: number }) {
  return (
    <span aria-hidden="true" className="block flex-none">
      <Face
        face={face}
        theme={theme}
        state="running"
        remain={REMAIN}
        total={3600}
        nowSec={NOW_SEC}
        size={size}
        fmt={fmt}
        lamp={lamp}
        lblTop={top}
        lblEnd={end}
        bare
        motion="off"
      />
    </span>
  );
});

const SMALL_LIGHT = {
  '--light-pane': '64px',
  '--light-bar': '7px',
  '--light-soft': '1.5px',
  '--light-slat': '10px',
  '--vibe-k': 0.32,
  '--w': '100cqw',
} as CSSProperties;

export const WALL = 'bg-[linear-gradient(100deg,var(--wall),var(--wall-hi))]';

// A small piece of the same wall. It never moves.
export function WallView({ vibe, p = 0.4 }: { vibe: TVibe; p?: number }) {
  return (
    <span
      aria-hidden="true"
      className={cn('@container absolute inset-0 isolate overflow-hidden rounded-[inherit]', WALL)}
      style={SMALL_LIGHT}
    >
      <WindowLight p={p} className={`vibe-${vibe}`} />
    </span>
  );
}

export function Tick({ small = false }: { small?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'absolute end-0 bottom-0 z-1 grid place-items-center bg-ink text-on-ink',
        small ? 'size-6 rounded-ss-key' : 'size-9 rounded-ss-control',
      )}
    >
      <Check className={small ? 'size-3.5' : 'size-[18px]'} strokeWidth={2.5} />
    </span>
  );
}

export function HelpLine({
  icon: Icon = Info,
  live,
  children,
}: {
  icon?: LucideIcon;
  live?: boolean;
  children: ReactNode;
}) {
  return (
    <p role={live ? 'status' : undefined} className="m-0 mt-4 flex items-start gap-2 type-small text-ink-2">
      <Icon className="mt-px size-5 flex-none" strokeWidth={1.75} aria-hidden="true" />
      <span className="min-w-0">{children}</span>
    </p>
  );
}

// A button can take itself away. Focus then goes to what came in its place, once that is drawn.
export function useMoveFocus(root: RefObject<HTMLElement | null>): (selector: string) => void {
  const next = useRef<string | null>(null);
  useEffect(() => {
    const selector = next.current;
    if (!selector) return;
    next.current = null;
    root.current?.querySelector<HTMLElement>(selector)?.focus();
  });
  return (selector) => {
    next.current = selector;
  };
}
