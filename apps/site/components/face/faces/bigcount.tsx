import { atRest, crossFade, fitSize, moves, pushUp, Reading, Status, useCount } from '../change';
import { column, EndLine, type IDrawProps, L, mono } from '../kit';

// Everything in one unit: the whole session as a single, large count of seconds.
export default function BigCount({ m }: IDrawProps) {
  const n = useCount(m.r, moves(m));
  const rest = atRest(m);
  const text = rest ? '∞' : n.toLocaleString('en-US');
  return (
    <div style={column(12)}>
      <Status m={m} />
      <Reading
        m={m}
        play={pushUp}
        clip
        text={text}
        style={{ fontSize: fitSize(text, 124, 312), fontWeight: 800, letterSpacing: '-0.035em' }}
      />
      {!rest && (
        <span className={L} style={mono(14, '.2em', m.accent)}>
          SECONDS
        </span>
      )}
      {!rest && (
        <Reading m={m} play={crossFade} mark={m.t.ink2} style={{ fontSize: 26, fontWeight: 600, color: m.t.ink2 }} />
      )}
      <EndLine m={m} px={15} />
    </div>
  );
}
