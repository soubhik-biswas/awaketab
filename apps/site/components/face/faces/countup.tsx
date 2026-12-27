import type { CSSProperties } from 'react';
import { atRest, crossFade, fitSize, moves, Reading, Status, useCount } from '../change';
import { pad } from '../geometry';
import { column, EndLine, type IDrawProps } from '../kit';

const read = (r: number): string => {
  const h = Math.floor(r / 3600);
  const ms = `${pad(Math.floor((r % 3600) / 60))}:${pad(r % 60)}`;
  return h > 0 ? `${h}:${ms}` : ms;
};

// The figures run up from zero to the time left, over an underline that is the session.
export default function Countup({ m }: IDrawProps) {
  const shown = useCount(m.r, moves(m));
  const open = atRest(m);
  const fs = fitSize(m.digits, 104);
  const rail: CSSProperties = { height: 7, borderRadius: 4 };
  return (
    <div style={column(18)}>
      <Status m={m} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Reading
          m={m}
          play={crossFade}
          text={open ? m.digits : read(shown)}
          mark={m.t.ink}
          style={{ fontSize: fs, fontWeight: 700, letterSpacing: '-0.04em' }}
        />
        <div style={{ ...rail, background: m.t.track }}>
          <div className="af-tr" style={{ ...rail, width: m.fracPct, background: m.accent }} />
        </div>
      </div>
      <EndLine m={m} px={15} />
    </div>
  );
}
