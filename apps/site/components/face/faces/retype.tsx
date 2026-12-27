'use client';

import { useEffect, useState } from 'react';
import { CARD_SHADOW, themed, type TThemed } from '../art';
import { fitSize, moves, Status } from '../change';
import { alpha } from '../geometry';
import { column, EndLine, type IDrawProps, MONO, PLATE } from '../kit';

const FIELD: TThemed<string> = { light: '#FFFFFF', dark: '#0F1117', oled: '#000000' };
const KEY_MS = 90;

const shared = (a: string, b: string): number => {
  let n = 0;
  while (n < a.length && a[n] === b[n]) n++;
  return n;
};

// Deletes back to the first character that changed and types the rest.
function useTyped(text: string, on: boolean): number {
  const [seen, setSeen] = useState(text);
  const [cut, setCut] = useState<number | null>(null);
  if (seen !== text) {
    setSeen(text);
    setCut(on ? shared(seen, text) : null);
  }
  useEffect(() => {
    if (cut === null) return;
    const id = setTimeout(() => {
      setCut(document.hidden || cut + 1 >= text.length ? null : cut + 1);
    }, KEY_MS);
    return () => {
      clearTimeout(id);
    };
  }, [cut, text]);
  return cut ?? text.length;
}

// A text field that keeps correcting itself: the caret deletes what is out of date and types the new time.
export default function Retype({ m }: IDrawProps) {
  const n = useTyped(m.digits, moves(m));
  const fs = fitSize(m.digits, 78, 248, 0.6);
  return (
    <div style={column(20)}>
      <Status m={m} />
      <div
        className={PLATE}
        style={{
          width: 312,
          height: 124,
          borderRadius: 24,
          background: themed(m.theme, FIELD),
          boxShadow: `${CARD_SHADOW[m.theme]}, 0 0 0 2px ${m.accent}, 0 0 0 7px ${alpha(m.accent, 0x26)}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: MONO,
          fontSize: fs,
          fontWeight: 500,
          lineHeight: 1,
          letterSpacing: '-0.04em',
        }}
      >
        <span>{m.digits.slice(0, n)}</span>
        <span
          className="afx-blink"
          style={{ width: 4, height: '1.05em', marginLeft: 4, borderRadius: 2, background: m.accent }}
        />
        <span style={{ visibility: 'hidden' }}>{m.digits.slice(n)}</span>
      </div>
      <EndLine m={m} px={15} />
    </div>
  );
}
