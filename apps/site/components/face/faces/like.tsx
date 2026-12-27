'use client';

import { useId, useLayoutEffect, useRef } from 'react';
import { WHITE } from '../art';
import { EASE_OUT, fitSize, moves, parts, pushUp, Status, Swap } from '../change';
import { alpha } from '../geometry';
import { EndLine, type IDrawProps } from '../kit';

const HEART =
  'M80 140 C34 106 10 80 10 48 C10 25 27 10 47 10 C61 10 73 17 80 30 C87 17 99 10 113 10 C133 10 150 25 150 48 C150 80 126 106 80 140 Z';

// A heart filled to the time left. It beats softly each second and lets a −1 float off with every minute.
export default function Like({ m }: IDrawProps) {
  const id = useId();
  const on = moves(m);
  const { a, b } = parts(m);
  const heart = useRef<SVGSVGElement>(null);
  const note = useRef<HTMLSpanElement>(null);
  const min = useRef(a);

  useLayoutEffect(() => {
    if (!m.live || !on || document.hidden || typeof heart.current?.animate !== 'function') return;
    heart.current.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.045)', offset: 0.25 }, { transform: 'scale(1)' }],
      {
        duration: 760,
        easing: 'ease-out',
      },
    );
  }, [m.live, on, m.s]);

  useLayoutEffect(() => {
    if (min.current === a) return;
    min.current = a;
    if (!m.live || !on || document.hidden || typeof note.current?.animate !== 'function') return;
    note.current.animate(
      [
        { transform: 'translateY(10px)', opacity: 0 },
        { transform: 'translateY(-6px)', opacity: 1, offset: 0.25 },
        { transform: 'translateY(-44px)', opacity: 0 },
      ],
      { duration: 1800, easing: EASE_OUT },
    );
  }, [a, m.live, on]);

  const f = m.indef ? 1 : m.ringFrac;
  return (
    <>
      <Status m={m} style={{ position: 'absolute', left: 0, top: 30, width: 360 }} />
      <svg
        ref={heart}
        style={{ position: 'absolute', left: 22, top: 84, transformOrigin: '50% 55%' }}
        width={150}
        height={141}
        viewBox="0 0 160 150"
        aria-hidden="true"
      >
        <clipPath id={id}>
          <path d={HEART} />
        </clipPath>
        <path d={HEART} style={{ fill: alpha(m.accent, 0x26) }} />
        <g clipPath={`url(#${id})`}>
          <rect
            className="af-tr"
            width={160}
            height={150}
            style={{ fill: m.accent, transform: `translateY(${(10 + (1 - f) * 130).toFixed(1)}px)` }}
          />
          <ellipse cx={46} cy={36} rx={20} ry={11} transform="rotate(-34 46 36)" style={{ fill: WHITE(0.34) }} />
        </g>
        <path d={HEART} fill="none" strokeWidth={4} strokeLinejoin="round" style={{ stroke: m.accent }} />
      </svg>
      <span
        ref={note}
        style={{ position: 'absolute', left: 138, top: 66, fontSize: 26, fontWeight: 800, color: m.accent, opacity: 0 }}
      >
        {m.indef ? '+1' : '−1'}
      </span>
      <div
        style={{
          position: 'absolute',
          left: 184,
          top: 84,
          width: 156,
          height: 141,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 6,
          lineHeight: 1,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        <Swap
          v={a}
          on={on}
          play={pushUp}
          clip
          style={{ fontSize: fitSize(a, 100, 150), fontWeight: 800, letterSpacing: '-0.04em' }}
        />
        {b && <span style={{ fontSize: 34, fontWeight: 600, color: m.t.ink2 }}>:{b}</span>}
      </div>
      <div style={{ position: 'absolute', left: 0, top: 254, width: 360, textAlign: 'center' }}>
        <EndLine m={m} px={15} />
      </div>
    </>
  );
}
