import { type CSSProperties, useId } from 'react';
import { BLACK, NAVY, type TThemed, WHITE } from '../art';
import { crossFade, fitSize, Reading } from '../change';
import { alpha, CX, CY, f1, type TPoint } from '../geometry';
import { column, D, EndLine, type IDrawProps, Kicker, Stars, type TStar, Svg } from '../kit';

const RAD = Math.PI / 180;
const TILT = 10 * RAD;
const SESSION = { rx: 133, ry: 86 } as const;
const MINUTE = { rx: 121, ry: 69 } as const;
const MOON = { rx: 108, ry: 53 } as const;
interface IPath {
  rx: number;
  ry: number;
}

// A place on an orbit seen at an angle: 0° is the far side, running clockwise, the whole system leaning to the left.
const at = ({ rx, ry }: IPath, deg: number, off = 0): TPoint => {
  const x = (rx + off) * Math.sin(deg * RAD);
  const y = -(ry + off * 0.8) * Math.cos(deg * RAD);
  return [CX + x * Math.cos(TILT) + y * Math.sin(TILT), CY - x * Math.sin(TILT) + y * Math.cos(TILT)];
};
// Bodies grow as they come round to the near side.
const near = (deg: number): number => 1 - 0.28 * Math.cos(deg * RAD);

const stops = (from: number, to: number): number[] =>
  Array.from({ length: Math.ceil((to - from) / 5) + 1 }, (_, i) => Math.min(to, from + i * 5));
const line = (o: IPath, from: number, to: number): string =>
  `M${stops(from, to)
    .map((deg) => at(o, deg).map(f1).join(' '))
    .join('L')}`;

// The way a body has still to go, drawn as a tail that widens toward it.
const tail = (o: IPath, to: number, w: number): string => {
  if (to <= 0) return '';
  const side = (k: number) =>
    stops(0, to).map((deg) =>
      at(o, deg, k * (0.4 + w * (deg / to) * near(deg)))
        .map(f1)
        .join(' '),
    );
  return `M${side(1).join('L')}L${side(-1).reverse().join('L')}Z`;
};

const ORBITS = [SESSION, MINUTE, MOON].map((o) => ({ far: line(o, -90, 90), close: line(o, 90, 270) }));

const STARS: readonly TStar[] = [
  [128, 34, 2],
  [152, 24, 3],
  [214, 30, 2],
  [246, 48, 2],
  [88, 62, 3],
  [282, 74, 2],
  [62, 100, 2],
  [72, 228, 2],
  [96, 256, 3],
  [276, 248, 2],
  [298, 218, 3],
];

// The sky seen through the dial: deep at night, a pale morning by day.
const SKY: TThemed<CSSProperties> = {
  light: {
    background: 'radial-gradient(circle at 50% 50%, #FFFFFF 0%, #EDF1FC 52%, #CFD9F2 100%)',
    boxShadow: `inset 0 6px 18px ${NAVY(0.16)}`,
  },
  dark: {
    background: 'radial-gradient(circle at 50% 50%, #1A2148 0%, #0C1026 52%, #05060F 100%)',
    boxShadow: `inset 0 8px 24px ${BLACK(0.7)}, inset 0 0 0 1px ${WHITE(0.05)}`,
  },
  oled: { background: '#000000' },
};

// A sphere lit from the top left: a pale crown, the body colour, then its shaded side.
function Sphere({ id, c }: { id: string; c: string }) {
  return (
    <radialGradient id={id} cx="34%" cy="30%" r="78%">
      <stop offset="0" style={{ stopColor: `color-mix(in srgb, ${c} 40%, #FFFFFF)` }} />
      <stop offset=".5" style={{ stopColor: c }} />
      <stop offset="1" style={{ stopColor: `color-mix(in srgb, ${c} 45%, #000000)` }} />
    </radialGradient>
  );
}

// A small planetary system leaning in space with the time at its heart: session, minutes and a moon for the seconds.
export default function Orbit({ m }: IDrawProps) {
  const { t, mc1, mc2, mc3 } = m;
  const id = `af-orbit${useId().replace(/[^a-zA-Z0-9_-]/gu, '')}`;
  const idle = m.st === 'idle';
  const halted = m.st === 'paused' || m.st === 'blocked' || m.st === 'unsupported';
  const sDeg = 360 * m.ringFrac;
  const mDeg = idle ? 360 : (m.m + m.s / 60) * 6;
  const [px, py] = at(SESSION, sDeg);
  const [ox, oy] = at(MINUTE, mDeg);
  const [sx, sy] = at(MOON, m.secDeg);
  const pr = 10 * near(sDeg);
  const mr = 6.5 * near(mDeg);
  // The planet's own ring, its near half drawn over the ball.
  const rim = (sweepFlag: 0 | 1): string =>
    `M${f1(px - pr * 1.75)} ${f1(py + pr * 0.45)}A${f1(pr * 1.8)} ${f1(pr * 0.5)} -14 0 ${sweepFlag} ${f1(px + pr * 1.75)} ${f1(py - pr * 0.45)}`;
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: 34,
          top: 9,
          width: 292,
          height: 292,
          borderRadius: '50%',
          ...SKY[m.theme],
        }}
      />
      <div
        className={D}
        style={{
          position: 'absolute',
          left: 60,
          top: 75,
          width: 240,
          height: 160,
          transform: 'rotate(-10deg)',
          background: `radial-gradient(50% 50% at 50% 50%, ${alpha(mc3, m.night ? 0x4d : 0x26)}, ${alpha(mc2, m.night ? 0x1f : 0x14)} 55%, transparent)`,
        }}
      />
      <Stars pts={STARS} colors={[t.ink2, mc2, mc3, t.ink2]} />
      <Svg>
        <defs>
          <Sphere id={`${id}p`} c={mc1} />
          <Sphere id={`${id}m`} c={mc2} />
          <Sphere id={`${id}s`} c={mc3} />
        </defs>
        {ORBITS.map((o) => (
          <g key={o.far} fill="none" style={{ stroke: t.ink2 }}>
            <path d={o.far} strokeWidth=".8" opacity=".28" />
            <path d={o.close} strokeWidth="1.3" opacity=".5" />
          </g>
        ))}
        <path d={tail(SESSION, sDeg, 3)} opacity={idle ? 0.45 : m.st === 'starting' ? 0.55 : 1} style={{ fill: mc1 }} />
        <path d={tail(MINUTE, mDeg, 1.7)} opacity={idle ? 0.35 : 0.85} style={{ fill: mc2 }} />
        <circle
          cx={f1(ox)}
          cy={f1(oy)}
          r={f1(mr)}
          strokeWidth="2.5"
          style={m.hollow ? { fill: t.ground, stroke: mc2 } : { fill: `url(#${id}m)` }}
        />
        <circle className="afx-pulse" cx={f1(px)} cy={f1(py)} r="15" opacity={m.haloOp} style={{ fill: mc1 }} />
        {m.hollow ? (
          <circle cx={f1(px)} cy={f1(py)} r={f1(pr)} strokeWidth="3.5" style={{ fill: t.ground, stroke: mc1 }} />
        ) : (
          <>
            <path className={D} d={rim(1)} fill="none" strokeWidth="1.6" opacity=".55" style={{ stroke: t.ink }} />
            <circle cx={f1(px)} cy={f1(py)} r={f1(pr)} fill={`url(#${id}p)`} />
            <path className={D} d={rim(0)} fill="none" strokeWidth="2" style={{ stroke: t.ink }} />
          </>
        )}
        <g className="af-tr" opacity={m.liveOp} style={{ transform: `translate(${f1(sx)}px, ${f1(sy)}px)` }}>
          <circle className={D} r="9" opacity=".22" style={{ fill: mc3 }} />
          <circle r={f1(4.4 * near(m.secDeg))} fill={`url(#${id}s)`} />
        </g>
      </Svg>
      <div style={{ ...column(3), height: 296 }}>
        <Kicker m={m} color={halted ? m.accent : t.ink2} style={{ lineHeight: 1.2 }} />
        <Reading
          m={m}
          play={crossFade}
          mark={mc2}
          style={{
            fontSize: fitSize(m.digits, 54, 150),
            fontWeight: 600,
            letterSpacing: '-0.045em',
            color: m.st === 'up' ? t.ink2 : t.ink,
          }}
        />
      </div>
      <div style={{ position: 'absolute', left: 95, top: 260, width: 170, textAlign: 'center', lineHeight: 1.1 }}>
        <EndLine m={m} brief px={13} />
      </div>
    </>
  );
}
