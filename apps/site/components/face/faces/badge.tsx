'use client';

import { useId, useLayoutEffect, useRef } from 'react';
import { onAccent, themed, type TThemed } from '../art';
import { atRest, crossFade, EASE_OUT, fitSize, moves, parts, Reading, Status, Swap, type TPlay } from '../change';
import { EndLine, type IDrawProps } from '../kit';

const BELL: TThemed<readonly [string, string]> = {
  light: ['#2B3245', '#0B1020'],
  dark: ['#F4F6FB', '#A9B3C7'],
  oled: ['#DDE2EC', '#8791A6'],
};
const grow: TPlay = (now, old) => {
  const o = { duration: 420, easing: EASE_OUT };
  now.animate(
    [
      { transform: 'scale(.5)', opacity: 0 },
      { transform: 'none', opacity: 1 },
    ],
    o,
  );
  old.animate([{ opacity: 1 }, { opacity: 0 }], { ...o, duration: 160 });
};

// A bell with the minutes left as its unread count; it swings once when the count changes.
export default function Badge({ m }: IDrawProps) {
  const id = useId();
  const on = moves(m);
  const { a } = parts(m);
  const bell = useRef<SVGGElement>(null);
  const min = useRef(a);
  const [hi, lo] = themed(m.theme, BELL);

  useLayoutEffect(() => {
    if (min.current === a) return;
    min.current = a;
    if (!m.live || !on || document.hidden || typeof bell.current?.animate !== 'function') return;
    bell.current.animate(
      [0, 11, -8, 5, -2, 0].map((deg) => ({ transform: `rotate(${deg}deg)` })),
      { duration: 1600, easing: 'ease-in-out' },
    );
  }, [a, m.live, on]);

  return (
    <>
      <Status m={m} style={{ position: 'absolute', left: 0, top: 14, width: 360 }} />
      <svg
        style={{ position: 'absolute', left: 95, top: 44 }}
        width={150}
        height={166}
        viewBox="0 0 150 166"
        aria-hidden="true"
      >
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={hi} />
          <stop offset="1" stopColor={lo} />
        </linearGradient>
        <g ref={bell} style={{ transformOrigin: '75px 8px' }}>
          <circle cx={75} cy={13} r={8} fill={`url(#${id})`} />
          <path
            d="M75 14 C44 14 28 36 28 66 C28 98 22 112 10 124 C6 128 8 134 14 134 H136 C142 134 144 128 140 124 C128 112 122 98 122 66 C122 36 106 14 75 14 Z"
            fill={`url(#${id})`}
          />
          <path d="M57 142 a18 18 0 0 0 36 0 Z" fill={`url(#${id})`} />
        </g>
      </svg>
      <div
        style={{
          position: 'absolute',
          left: 188,
          top: 40,
          minWidth: 84,
          height: 84,
          padding: '0 14px',
          borderRadius: 42,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: m.accent,
          color: onAccent(m.night),
          boxShadow: `0 0 0 6px ${m.t.ground}`,
          lineHeight: 1,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        <Swap
          v={a}
          on={on}
          play={grow}
          style={{ fontSize: fitSize(a, 48, 104), fontWeight: 800, letterSpacing: '-0.04em' }}
        />
      </div>
      <div style={{ position: 'absolute', left: 0, top: 220, width: 360 }}>
        {!atRest(m) && (
          <Reading
            m={m}
            play={crossFade}
            style={{ fontSize: fitSize(m.digits, 44), fontWeight: 700, letterSpacing: '-0.03em' }}
          />
        )}
      </div>
      <div style={{ position: 'absolute', left: 0, top: 276, width: 360, textAlign: 'center' }}>
        <EndLine m={m} px={15} />
      </div>
    </>
  );
}
