'use client';

import { useEffect, useState } from 'react';
import { formatUntil } from '@/lib/format';

// The time now, read again twice a minute; null until the page runs in a browser, whose clock is the one that counts.
export function useNow(): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = (): void => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

// The wall-clock end of a session started now ("11:32 AM", or "11:32 AM tomorrow"), in the visitor's own clock.
export function EndsAt({
  minutes,
  locale,
  tomorrow,
  fallback,
}: {
  minutes: number;
  locale: string;
  tomorrow: string;
  fallback: string;
}) {
  const now = useNow();
  if (now === null) return <span>{fallback}</span>;
  const word = tomorrow.replace('{time}', '').trim();
  return <span>{formatUntil(now + minutes * 60_000, now, { locale, tomorrow: word })}</span>;
}
