'use client';

import { useTheme } from 'next-themes';
import { useEffect, useRef, useState } from 'react';
import { Face, type TFaceId, type TFaceTheme } from '@/components/face';
import { cn } from '@/lib/utils';

// A still clock that fills its column. The box keeps the artboard's shape from the first paint, so nothing moves when
// the drawing arrives, and the face's code loads only when the box is close to the screen.
export function DayFace({
  face,
  now,
  remain,
  indef = false,
  night = false,
  fmt,
  top,
  end,
  className,
}: {
  face: TFaceId;
  now: number;
  remain: number;
  indef?: boolean;
  night?: boolean;
  fmt: 12 | 24;
  top?: string | undefined;
  end?: string | undefined;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(0);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = new ResizeObserver(([entry]) => {
      if (entry) setSize(Math.round(entry.contentRect.width));
    });
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        near.disconnect();
        fit.observe(el);
      },
      { rootMargin: '1000px' },
    );
    near.observe(el);
    return () => {
      near.disconnect();
      fit.disconnect();
    };
  }, []);

  const theme: TFaceTheme = resolvedTheme === 'oled' ? 'oled' : night || resolvedTheme === 'dark' ? 'dark' : 'light';
  return (
    <div ref={box} aria-hidden="true" className={cn('aspect-[8/7] w-full', className)}>
      {size > 0 && (
        <Face
          face={face}
          theme={theme}
          state="running"
          size={size}
          total={3600}
          remain={remain}
          nowSec={now}
          indef={indef}
          fmt={fmt}
          motion="off"
          bare
          {...(top ? { lblTop: top } : {})}
          {...(end ? { lblEnd: end } : {})}
        />
      )}
    </div>
  );
}
