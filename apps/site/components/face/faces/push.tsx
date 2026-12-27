import { fitSize, moves, parts, pushUp, Status, Swap } from '../change';
import { column, EndLine, type IDrawProps } from '../kit';

// Giant minutes: the next value comes up from below and pushes the last one out.
export default function Push({ m }: IDrawProps) {
  const { a, b } = parts(m);
  const on = moves(m);
  const fs = fitSize(a, 172, 226);
  return (
    <div style={column(14)}>
      <Status m={m} />
      <div
        style={{ display: 'flex', alignItems: 'center', gap: 16, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}
      >
        <Swap
          v={a}
          on={on}
          play={pushUp}
          clip
          style={{ fontSize: fs, fontWeight: 800, letterSpacing: '-0.04em', paddingRight: '.04em' }}
        />
        {b && (
          <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, color: m.accent }}>
            <svg className="afx-breath" width="26" height="18" viewBox="0 0 26 18" aria-hidden="true">
              <path d={m.indef ? 'M13 1 L25 17 H1 Z' : 'M1 1 H25 L13 17 Z'} style={{ fill: m.accent }} />
            </svg>
            <Swap
              v={b}
              on={on}
              play={pushUp}
              clip
              style={{ fontSize: 46, fontWeight: 700, letterSpacing: '-0.04em' }}
            />
          </span>
        )}
      </div>
      <EndLine m={m} px={15} />
    </div>
  );
}
