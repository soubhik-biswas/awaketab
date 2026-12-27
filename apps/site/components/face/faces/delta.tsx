import { onAccent } from '../art';
import { crossFade, fitSize, moves, pushUp, Reading, Status, Swap } from '../change';
import { column, EndLine, type IDrawProps } from '../kit';

// The time left over a badge with the change since the start, like a figure on a dashboard.
export default function Delta({ m }: IDrawProps) {
  // A no-end session has no total to fall from, so its badge says how many minutes it has gained.
  const text = m.indef ? `${m.st === 'idle' ? 0 : Math.floor(m.r / 60)} min` : `${Math.round((1 - m.ringFrac) * 100)}%`;
  return (
    <div style={column(20)}>
      <Status m={m} />
      <Reading
        m={m}
        play={pushUp}
        clip
        mark={m.t.ink2}
        style={{ fontSize: fitSize(m.digits, 102), fontWeight: 800, letterSpacing: '-0.04em' }}
      />
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          height: 46,
          padding: '0 20px',
          borderRadius: 23,
          background: m.accent,
          color: onAccent(m.night),
          fontSize: 25,
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        <svg width="18" height="14" viewBox="0 0 18 14" aria-hidden="true">
          <path d={m.indef ? 'M9 1 L17 13 H1 Z' : 'M1 1 H17 L9 13 Z'} fill="currentColor" />
        </svg>
        <Swap v={text} on={moves(m)} play={crossFade} />
      </span>
      <EndLine m={m} px={15} />
    </div>
  );
}
