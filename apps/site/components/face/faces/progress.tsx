import { atRest, crossFade, fitSize, moves, parts, Reading, Status, Swap } from '../change';
import { alpha } from '../geometry';
import { big, column, EndLine, type IDrawProps } from '../kit';

const W = 296;

// How much is left, as a percentage that rides the end of its bar.
export default function Progress({ m }: IDrawProps) {
  const pct = m.indef ? parts(m).a : m.pctLabel;
  const f = m.indef ? 1 : m.ringFrac;
  return (
    <div style={column(18)}>
      <Status m={m} />
      <div style={{ width: W, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ position: 'relative', height: 84 }}>
          <div
            className="af-tr"
            style={{
              position: 'absolute',
              bottom: 0,
              // The figure's right edge follows the bar until there is no room left of it.
              width: `max(${pct.length > 3 ? 214 : 162}px, ${(f * 100).toFixed(1)}%)`,
              textAlign: 'right',
            }}
          >
            <Swap
              v={pct}
              on={moves(m)}
              play={crossFade}
              style={{ ...big(fitSize(pct, 84, 210), 800, '-0.04em'), whiteSpace: 'nowrap' }}
            />
          </div>
        </div>
        <div style={{ height: 18, borderRadius: 9, background: m.t.track, overflow: 'hidden' }}>
          <div
            className="af-tr"
            style={{
              height: 18,
              width: `${(f * 100).toFixed(1)}%`,
              borderRadius: 9,
              background: `linear-gradient(90deg, ${alpha(m.accent, 0x99)}, ${m.accent})`,
            }}
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Reading
            m={m}
            play={crossFade}
            text={atRest(m) ? '' : m.digits}
            style={{ fontSize: m.long ? 22 : 28, fontWeight: 600, letterSpacing: '-0.02em' }}
          />
          <EndLine m={m} px={15} />
        </div>
      </div>
    </div>
  );
}
