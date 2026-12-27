import { BLACK, NAVY, onAccent } from '../art';
import { crossFade, fitSize, Reading } from '../change';
import { alpha, dash, f1 } from '../geometry';
import { D, EndLine, type IDrawProps, Kicker, L, lmin, MONO, Svg } from '../kit';
import type { TFaceModel } from '../model';

const W = 21;
// The rings stop at 9 o'clock; the open quarter carries the reading.
const TURN = 0.75;

interface IBand {
  m: TFaceModel;
  r: number;
  f: number;
  color: string;
}

function Band({ m, r, f, color }: IBand) {
  const c = 2 * Math.PI * r;
  const top = 155 - r;
  const on = f > 0;
  const ring = { cx: 180, cy: 155, r, fill: 'none', strokeWidth: W, strokeLinecap: 'round' } as const;
  return (
    <>
      <circle
        {...ring}
        transform="rotate(-90 180 155)"
        style={{ stroke: alpha(color, m.night ? 0x26 : 0x22), strokeDasharray: dash(c, TURN) }}
      />
      <circle
        className="af-tr"
        {...ring}
        transform="rotate(-90 180 155)"
        opacity={on ? 1 : 0}
        style={{ stroke: color, strokeDasharray: dash(c, f * TURN) }}
      />
      <g
        className="af-tr"
        opacity={on ? 1 : 0}
        style={{ transform: `rotate(${f1(360 * TURN * f)}deg)`, transformOrigin: '180px 155px' }}
      >
        <circle className={D} cx="182.5" cy={top} r={W / 2} style={{ fill: m.night ? BLACK(0.28) : NAVY(0.16) }} />
        <circle cx="180" cy={top} r={W / 2} style={{ fill: color }} />
        {m.hollow ? (
          <circle cx="180" cy={top} r="6.5" style={{ fill: m.t.panel }} />
        ) : (
          <circle cx="180" cy={top} r="3.4" style={{ fill: onAccent(m.night) }} />
        )}
      </g>
    </>
  );
}

// Session, minutes and seconds as three rings cut open at the top left, each starting beside its own figure.
export default function Rings({ m }: IDrawProps) {
  const { t } = m;
  const idle = m.st === 'idle';
  const bands = [
    { r: 126, f: idle ? 1 : m.frac, color: m.accent, text: m.indef ? '' : m.pctLabel },
    { r: 100, f: idle ? 1 : (m.m + m.s / 60) / 60, color: m.mc2, text: String(m.m) },
    { r: 74, f: idle ? 1 : m.s / 60, color: m.mc3, text: String(m.s) },
  ];
  return (
    <>
      <Svg>
        {bands.map((b) => (
          <Band key={b.r} m={m} r={b.r} f={b.f} color={b.color} />
        ))}
      </Svg>
      {bands.map((b) => (
        <span
          key={b.r}
          className={L}
          style={{
            position: 'absolute',
            left: 84,
            top: 155 - b.r - 12,
            width: 78,
            height: 24,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            fontFamily: MONO,
            fontSize: lmin(14),
            fontWeight: 600,
            fontVariantNumeric: 'tabular-nums',
            color: b.color,
          }}
        >
          {idle ? '' : b.text}
        </span>
      ))}
      <div
        style={{
          position: 'absolute',
          left: 48,
          top: 88,
          width: 162,
          height: 60,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Reading
          m={m}
          play={crossFade}
          mark={t.ink2}
          style={{
            fontSize: fitSize(m.digits, 53, 154),
            fontWeight: 700,
            letterSpacing: '-0.045em',
            color: m.st === 'up' ? t.ink2 : t.ink,
          }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 126,
          top: 150,
          width: 108,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          lineHeight: 1.15,
          gap: 3,
        }}
      >
        <Kicker m={m} />
        <EndLine m={m} brief px={13} />
      </div>
    </>
  );
}
