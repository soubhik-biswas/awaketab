'use client';

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { useTranslations } from 'next-intl';
import { useReducedMotion } from '@/components/face/use-reduced-motion';
import { Button } from '@/components/ui/button';
import { HOLD_MS } from '@/lib/surfaces/kiosk';

const SECONDS = HOLD_MS / 1000;
const isPress = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter';

// Press and hold for three seconds, by touch, mouse, Space or Enter. Letting go early empties the bar.
export function HoldToLeave({ onDone }: { onDone: () => void }) {
  const t = useTranslations('surfaces.wall');
  const reduced = useReducedMotion();
  const [left, setLeft] = useState<number | null>(null);
  const timer = useRef(0);
  const held = left !== null;

  const stop = () => {
    window.clearInterval(timer.current);
    timer.current = 0;
    setLeft(null);
  };
  const start = () => {
    if (timer.current) return;
    let rest = SECONDS;
    setLeft(rest);
    timer.current = window.setInterval(() => {
      rest -= 1;
      if (rest > 0) {
        setLeft(rest);
        return;
      }
      stop();
      onDone();
    }, 1000);
  };
  useEffect(() => () => window.clearInterval(timer.current), []);

  const filled = left === null ? 0 : reduced ? (SECONDS - left) / SECONDS : 1;
  return (
    <Button
      type="button"
      variant="ghost"
      className="wall-leave"
      data-held={held}
      aria-label={held ? undefined : t('leaveLabel')}
      onPointerDown={(e) => {
        if (e.button === 0) start();
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (!isPress(e)) return;
        e.preventDefault();
        if (!e.repeat) start();
      }}
      onKeyUp={(e) => {
        if (!isPress(e)) return;
        e.preventDefault();
        stop();
      }}
      onBlur={stop}
      // A screen reader or switch sends a click with no press behind it and cannot hold, so it unlocks at once.
      onClick={(e) => {
        if (e.detail === 0) onDone();
      }}
    >
      <span>{left === null ? t('leave') : t('holding', { seconds: left })}</span>
      <i aria-hidden="true" style={{ '--v': filled, '--hold': `${HOLD_MS}ms` } as CSSProperties} />
    </Button>
  );
}
