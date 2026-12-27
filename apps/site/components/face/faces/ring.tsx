import { useId } from 'react';
import { BLACK, NAVY, WHITE } from '../art';
import { crossFade, Reading } from '../change';
import { alpha, f1, P, ticks } from '../geometry';
import { column, D, EndLine, fit, type IDrawProps, Kicker, Svg, sweep } from '../kit';
import type { TFaceModel } from '../model';

const R = 138;
const BAND = 'radial-gradient(circle, transparent 0 132.5px, #000 133px 143px, transparent 143.5px)';
const SWEEP = 'radial-gradient(circle, transparent 0 106.8px, #000 107.3px 108.7px, transparent 109.2px)';
// How far along the dial the lamp's light reaches, in degrees.
const REACH = 80;

interface IMark {
  w: number;
  op: string;
  d: string;
}

// The sixty marks, brightest beside the lamp, grouped so marks of one weight and brightness are a single path.
function marks(m: TFaceModel, deg: number): IMark[] {
  const groups = new Map<string, IMark>();
  for (let i = 0; i < 60; i++) {
    const [r1, w] = i % 15 === 0 ? ([113, 2.8] as const) : i % 5 === 0 ? ([117, 2] as const) : ([121.5, 1.3] as const);
    const dist = Math.abs(((6 * i - deg + 540) % 360) - 180);
    const light = m.multi ? Math.max(0, 1 - dist / REACH) ** 2 : 0;
    const base = m.ringFrac > 0 && 6 * i <= deg + 0.01 ? 0.45 : 0.2;
    const op = f1(base + (1 - base) * light);
    const key = `${w}|${op}`;
    const g = groups.get(key) ?? { w, op, d: '' };
    g.d += ticks(r1, 127, 60, (n) => n === i);
    groups.set(key, g);
  }
  return Array.from(groups.values());
}

// The signature: a lamp rides the end of the arc and lights the part of the dial it is passing.
export default function Ring({ m }: IDrawProps) {
  const { t, accent } = m;
  const id = `af-ring-lamp${useId().replace(/[^a-zA-Z0-9_-]/gu, '')}`;
  const deg = 360 * m.ringFrac;
  const [x, y] = P(R, deg);
  const starting = m.st === 'starting';
  const halted = m.st === 'paused' || m.st === 'blocked' || m.st === 'unsupported';
  const shown = m.ringFrac > 0;
  const faint = `color-mix(in srgb, ${accent} 26%, ${t.track})`;
  const d = deg.toFixed(2);
  const tick = m.digits.lastIndexOf(':');
  return (
    <>
      <div
        className={D}
        style={{
          position: 'absolute',
          left: 34,
          top: 9,
          width: 292,
          height: 292,
          borderRadius: '50%',
          opacity: m.awake ? 1 : 0,
          background: `radial-gradient(circle 150px at ${f1(x - 34)}px ${f1(y - 9)}px, ${alpha(accent, m.night ? 0x4d : 0x2b)}, ${alpha(accent, m.night ? 0x14 : 0x0d)} 48%, transparent)`,
        }}
      />
      <Svg>
        <defs>
          <radialGradient id={id} cx="38%" cy="34%" r="70%">
            <stop offset="0" style={{ stopColor: `color-mix(in srgb, ${accent} 30%, #FFFFFF)` }} />
            <stop offset=".6" style={{ stopColor: accent }} />
            <stop offset="1" style={{ stopColor: accent }} />
          </radialGradient>
        </defs>
        <g className={D} strokeLinecap="round" style={{ stroke: t.ink }}>
          {marks(m, deg).map((g) => (
            <path key={`${g.w}${g.op}`} d={g.d} strokeWidth={g.w} opacity={g.op} />
          ))}
        </g>
        <circle cx="180" cy="155" r={R} fill="none" strokeWidth="10" style={{ stroke: t.track }} />
        {starting && (
          <circle
            cx="180"
            cy="155"
            r={R}
            fill="none"
            strokeWidth="10"
            strokeDasharray="3 11.45"
            style={{ stroke: accent }}
          />
        )}
        {shown && !starting && <circle cx="180" cy="17" r="5" style={{ fill: faint }} />}
      </Svg>
      {!starting && (
        <div
          style={{
            position: 'absolute',
            left: 34,
            top: 9,
            width: 292,
            height: 292,
            borderRadius: '50%',
            opacity: m.st === 'idle' ? 0.55 : 1,
            background: `conic-gradient(${faint} 0deg, ${accent} ${d}deg, transparent ${d}deg 360deg)`,
            WebkitMaskImage: BAND,
            maskImage: BAND,
          }}
        />
      )}
      <Svg>
        <circle
          className={D}
          cx={f1(x + 0.8)}
          cy={f1(y + 2)}
          r="12.5"
          style={{ fill: m.night ? BLACK(0.4) : NAVY(0.16) }}
        />
        <circle className="afx-pulse" cx={f1(x)} cy={f1(y)} r="14" opacity={m.haloOp} style={{ fill: accent }} />
        {m.hollow ? (
          <circle cx={f1(x)} cy={f1(y)} r="9.5" strokeWidth="4" style={{ fill: t.panel, stroke: accent }} />
        ) : (
          <circle cx={f1(x)} cy={f1(y)} r="11.5" fill={`url(#${id})`} />
        )}
        {m.awake && <circle className={D} cx={f1(x)} cy={f1(y)} r="4" style={{ fill: WHITE(0.92) }} />}
      </Svg>
      <div
        className="afx-s"
        style={{ position: 'absolute', left: 68, top: 43, width: 224, height: 224, opacity: m.liveOp, ...sweep(m) }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            background: `conic-gradient(transparent 0deg 300deg, ${alpha(accent, 0xb3)} 360deg)`,
            WebkitMaskImage: SWEEP,
            maskImage: SWEEP,
          }}
        />
      </div>
      <div style={column(8)}>
        <Kicker m={m} color={halted ? accent : t.ink2} />
        <Reading
          m={m}
          play={crossFade}
          mark={t.ink2}
          cell={(i) => ({ fontWeight: i < tick ? 600 : 300 })}
          style={{
            fontSize: fit(m, m.long ? 52 : 76, 45),
            letterSpacing: '-0.045em',
            ...(m.st === 'up' ? { color: t.ink2 } : {}),
          }}
        />
        <EndLine m={m} px={15} style={{ maxWidth: 178, textAlign: 'center', lineHeight: 1.15 }} />
      </div>
    </>
  );
}
