'use client';

import { useTheme } from 'next-themes';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Face, type TFaceTheme } from '@/components/face';
import './house.css';

type TRoom = 'bed' | 'study' | 'kitchen' | 'living' | 'hall';

// How much of each screen's width its clock takes.
const FACE: Record<TRoom, number> = { bed: 0.8, study: 0.5, kitchen: 0.68, living: 0.45, hall: 0.8 };
const ROOMS: readonly TRoom[] = ['bed', 'study', 'kitchen', 'living', 'hall'];
const NOW_SEC = 11 * 3600 + 47 * 60 + 48;

function Screen({ room, on, theme }: { room: TRoom; on: boolean; theme: TFaceTheme }) {
  const glass = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = glass.current;
    if (!el) return;
    const seen = new ResizeObserver(([entry]) => setWidth(Math.round(entry?.contentRect.width ?? 0)));
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  return (
    <div className="pro-dev" data-room={room}>
      <div ref={glass} className="pro-glass">
        <div className="pro-lit" data-on={on || undefined}>
          <i className="pro-beam" />
          {on && width > 0 ? (
            <Face
              face="ring"
              theme={theme}
              state="running"
              remain={2292}
              total={3600}
              nowSec={NOW_SEC}
              size={Math.round(width * FACE[room])}
              bare
              motion="off"
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

// One beam falls through the whole house, and every screen Pro runs on shows its own piece of it. A screen that is
// added while the house is in view lights up like a window at dawn.
export function House({ lit = 'all', tall = false }: { lit?: 'all' | 'first' | 'none'; tall?: boolean }) {
  const t = useTranslations('proflow.daylight.house');
  const { resolvedTheme } = useTheme();
  const theme: TFaceTheme = resolvedTheme === 'dark' || resolvedTheme === 'oled' ? resolvedTheme : 'light';
  const isOn = (room: TRoom) => lit === 'all' || (lit === 'first' && room === 'study');
  return (
    <div className="pro-house" data-tall={tall || undefined} role="img" aria-label={t(`say.${lit}`)}>
      <div className="pro-shell" aria-hidden="true">
        <div className="pro-inside">
          <i className="pro-beam" />
        </div>
        <b className="pro-floor" data-n="1" />
        <b className="pro-floor" data-n="2" />
        <b className="pro-wall" data-n="1" />
        <b className="pro-wall" data-n="2" />
        {ROOMS.map((room) => (
          <b key={room} className="pro-stand" data-room={room} />
        ))}
        {ROOMS.map((room) => (
          <Screen key={room} room={room} on={isOn(room)} theme={theme} />
        ))}
        {ROOMS.map((room) => (
          <span key={room} className="pro-room" data-room={room}>
            {t(room)}
          </span>
        ))}
      </div>
    </div>
  );
}
