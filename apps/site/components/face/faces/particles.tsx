import { EASE_OUT, Status } from '../change';
import { DOT_COLS, DOT_FONT, DOT_ROWS, dotLayout } from '../dot-font';
import { f1 } from '../geometry';
import { EndLine, type IDrawProps } from '../kit';

const PER_FIGURE = 120;

// A fixed scatter from the grain's number, so the server and the browser place every grain the same way.
const noise = (n: number): number => {
  const x = Math.sin(n * 12.9898) * 43_758.5453;
  return x - Math.floor(x);
};

// The lit cells of each figure, as grid points.
const POINTS: Readonly<Record<string, readonly (readonly [number, number])[]>> = Object.fromEntries(
  Object.entries(DOT_FONT).map(([ch, rows]) => [
    ch,
    rows.flatMap((row, r) => Array.from(row).flatMap((on, c) => (on === '1' ? [[c, r] as const] : []))),
  ]),
);

// Figures made of loose grains. When one changes, its grains drift over to the shape of the next.
export default function Particles({ m }: IDrawProps) {
  const text = m.digits === '∞' ? '--:--' : m.digits;
  const { cols, cells } = dotLayout(text);
  const p = Math.min(12.4, 328 / cols);
  const x0 = 180 - ((cols - 1) * p) / 2;
  const y0 = 156 - ((DOT_ROWS - 1) * p) / 2;
  const count = m.compact ? PER_FIGURE / 2 : PER_FIGURE;
  return (
    <>
      <Status m={m} style={{ position: 'absolute', left: 0, top: 46, width: 360 }} />
      <svg
        style={{ position: 'absolute', left: 0, top: 0 }}
        width={360}
        height={310}
        viewBox="0 0 360 310"
        aria-hidden="true"
      >
        {cells.map(({ ch, x, back }) => {
          const colon = ch === ':';
          const pts = colon
            ? ([
                [0, 2],
                [0, 4],
              ] as const)
            : (POINTS[ch] ?? []);
          const n = colon ? 16 : count;
          return (
            <g key={back} className={colon ? 'afx-blink' : undefined}>
              {Array.from({ length: n }, (_, i) => {
                const [c, r] = pts[i % pts.length] ?? [(DOT_COLS - 1) / 2, 3];
                const seed = back * 97 + i;
                const gx = x0 + (x + c) * p + (noise(seed) - 0.5) * p * 0.95;
                const gy = y0 + r * p + (noise(seed + 0.37) - 0.5) * p * 0.95;
                return (
                  <circle
                    key={i}
                    r={f1((1.1 + noise(seed + 0.71) * 1.5) * (m.compact ? 1.5 : 1) * (p / 12.4))}
                    style={{
                      fill: colon || i % 3 !== 0 ? m.accent : m.t.ink,
                      opacity: (0.72 + noise(seed + 0.13) * 0.28).toFixed(2),
                      transform: `translate(${f1(gx)}px, ${f1(gy)}px)`,
                      transition: `transform ${(0.45 + noise(seed + 0.5) * 0.4).toFixed(2)}s ${EASE_OUT}`,
                    }}
                  />
                );
              })}
            </g>
          );
        })}
      </svg>
      <div style={{ position: 'absolute', left: 0, top: 238, width: 360, textAlign: 'center' }}>
        <EndLine m={m} px={15} />
      </div>
    </>
  );
}
