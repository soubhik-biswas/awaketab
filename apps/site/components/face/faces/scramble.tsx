'use client';

import { useEffect, useState } from 'react';
import { fitSize, moves, Status } from '../change';
import { column, EndLine, type IDrawProps, MONO } from '../kit';

const NOISE = '4#7%0&2$9?5*8+1=3@6';
const STEP_MS = 55;
const STEPS = 7;

// A character that runs through noise before it settles; i offsets the noise so neighbours never match.
function Cipher({ ch, i, on }: { ch: string; i: number; on: boolean }) {
  const [seen, setSeen] = useState(ch);
  const [left, setLeft] = useState(0);
  if (seen !== ch) {
    setSeen(ch);
    setLeft(on ? STEPS : 0);
  }
  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => {
      setLeft(document.hidden ? 0 : left - 1);
    }, STEP_MS);
    return () => {
      clearTimeout(id);
    };
  }, [left]);
  return <>{left > 0 ? NOISE[(left * 5 + i * 3 + Number(ch)) % NOISE.length] : ch}</>;
}

// Coded figures on their own lines: a digit that changes runs through noise, then settles.
export default function Scramble({ m }: IDrawProps) {
  const on = moves(m);
  const chars = Array.from(m.digits);
  const fs = fitSize(m.digits, 84, 292, 0.72);
  return (
    <div style={column(20)}>
      <Status m={m} />
      <div style={{ display: 'flex', fontFamily: MONO, fontSize: fs, fontWeight: 600, lineHeight: 1, color: m.accent }}>
        {chars.map((ch, i) => {
          const digit = /\d/u.test(ch);
          return (
            <span
              key={chars.length - i}
              className={digit ? undefined : 'afx-blink'}
              style={{
                width: ch === '∞' ? undefined : `${digit ? 0.66 : 0.4}em`,
                margin: '0 .03em',
                paddingBottom: '.12em',
                textAlign: 'center',
                borderBottom: `4px solid ${digit ? m.t.ink2 : 'transparent'}`,
              }}
            >
              {digit ? <Cipher ch={ch} i={i} on={on} /> : ch}
            </span>
          );
        })}
      </div>
      <EndLine m={m} px={15} />
    </div>
  );
}
