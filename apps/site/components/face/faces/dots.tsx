import { crossFade, fitSize, Reading } from '../change';
import { f1, P } from '../geometry';
import { column, DISPLAY, EndLine, type IDrawProps, Kicker, Svg } from '../kit';

const MINUTES = 60;
// The halftone screen: each minute is a spoke of four dots that shrink toward the centre.
const ROWS = [
  { rr: 136, r: 5.7 },
  { rr: 123.5, r: 4.2 },
  { rr: 112.8, r: 2.9 },
  { rr: 103.8, r: 1.7 },
] as const;

const dot = (rr: number, deg: number, r: number): string => {
  const [x, y] = P(rr, deg);
  const d = (2 * r).toFixed(2);
  const q = r.toFixed(2);
  return `M${(x - r).toFixed(2)} ${f1(y)}a${q} ${q} 0 1 0 ${d} 0a${q} ${q} 0 1 0 -${d} 0`;
};
// Every other row sits half a step round, as on a printed screen.
const spoke = (i: number, k: number): string =>
  ROWS.map((row, j) => dot(row.rr, i * 6 + (j % 2) * 3, row.r * k)).join('');

// Sixty minutes printed as a halftone sunburst that swells toward the minute now burning.
export default function Dots({ m }: IDrawProps) {
  const litN = m.st === 'idle' ? MINUTES : Math.round(m.frac * MINUTES);
  const c = m.heat(m.frac);
  const swell = (i: number): number => 0.42 + 0.58 * ((i + 1) / Math.max(1, litN)) ** 1.4;
  let lit = '';
  let spent = '';
  for (let i = 0; i < MINUTES; i++) {
    if (i < litN - 1) lit += spoke(i, swell(i));
    else if (i >= litN) spent += dot(ROWS[0].rr, i * 6, i % 5 === 0 ? 2.6 : 1.6);
  }
  // Outlined dots mean the screen is not held.
  const ink = m.hollow || m.st === 'starting' ? { fill: 'none', stroke: c, strokeWidth: 1.2 } : { fill: c };
  return (
    <>
      <Svg>
        <path d={spent} opacity=".42" style={{ fill: m.t.ink2 }} />
        <path d={lit} style={ink} />
        {litN > 0 && <path className={m.live ? 'afx-breath' : undefined} d={spoke(litN - 1, 1.08)} style={ink} />}
      </Svg>
      <div style={column(5)}>
        <Kicker m={m} />
        <Reading
          m={m}
          play={crossFade}
          mark={c}
          style={{
            fontFamily: DISPLAY,
            fontSize: fitSize(m.digits, 62, 178, 0.64),
            fontWeight: 800,
            letterSpacing: '-0.04em',
            color: m.st === 'up' ? m.t.ink2 : m.t.ink,
          }}
        />
        <EndLine m={m} brief px={13} style={{ maxWidth: 146, textAlign: 'center', lineHeight: 1.15 }} />
      </div>
    </>
  );
}
