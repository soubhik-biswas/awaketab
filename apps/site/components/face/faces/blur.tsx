import type { CSSProperties } from 'react';
import { EASE_OUT, fitSize, Reading, Status, type TPlay } from '../change';
import { column, D, EndLine, type IDrawProps } from '../kit';

const pass: TPlay = (now, old) => {
  const o = { duration: 480, easing: EASE_OUT };
  now.animate(
    [
      { transform: 'translateY(70%) scaleY(1.3)', filter: 'blur(9px)', opacity: 0 },
      { transform: 'none', filter: 'blur(0)', opacity: 1 },
    ],
    o,
  );
  old.animate(
    [
      { transform: 'none', filter: 'blur(0)', opacity: 1 },
      { transform: 'translateY(-70%) scaleY(1.3)', filter: 'blur(9px)', opacity: 0 },
    ],
    o,
  );
};

const TRAIL = [
  [34, 0.09, 7],
  [22, 0.15, 4.5],
  [11, 0.24, 2.5],
] as const;

// Figures caught in passing: each change streaks through, and the reading keeps a soft trail below it.
export default function Blur({ m }: IDrawProps) {
  const fs = fitSize(m.digits, 108);
  const type: CSSProperties = { fontSize: fs, fontWeight: 800, letterSpacing: '-0.04em' };
  return (
    <div style={column(26)}>
      <Status m={m} />
      <div style={{ position: 'relative' }}>
        {TRAIL.map(([y, opacity, blur]) => (
          <span
            key={y}
            className={D}
            style={{
              ...type,
              position: 'absolute',
              inset: 0,
              textAlign: 'center',
              lineHeight: 1,
              whiteSpace: 'nowrap',
              fontVariantNumeric: 'tabular-nums',
              color: m.accent,
              opacity,
              filter: `blur(${blur}px)`,
              transform: `translateY(${y}px)`,
            }}
          >
            {m.digits}
          </span>
        ))}
        <Reading m={m} play={pass} style={{ ...type, position: 'relative' }} />
      </div>
      <EndLine m={m} px={15} />
    </div>
  );
}
