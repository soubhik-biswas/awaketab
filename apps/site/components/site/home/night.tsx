'use client';

import { useTheme } from 'next-themes';
import type { ReactNode } from 'react';
import { useIsClient } from 'usehooks-ts';
import { WindowLight } from '@/components/daylight/window-light';
import { cn } from '@/lib/utils';

// The last part of the day is always night: the dark theme, or pure black for someone who chose OLED.
export function Night({ children }: { children: ReactNode }) {
  const { resolvedTheme } = useTheme();
  const mounted = useIsClient();
  return (
    <div className={cn('site-night text-ink', mounted && resolvedTheme === 'oled' ? 'oled' : 'dark')}>
      <WindowLight p={0.62} glow={0.8} />
      {children}
    </div>
  );
}
