import { type CSSProperties, useId } from 'react';
import { NAVY, WHITE } from '../art';
import { crossFade, fitSize, Reading, Status } from '../change';
import { alpha, f1 } from '../geometry';
import { card, D, DISPLAY, EndLine, type IDrawProps, PLATE, Stars, type TStar } from '../kit';

// A frozen lake below a line of spruce at SHORE on the 332 × 282 card.
const W = 332;
const H = 282;
const SHORE = 166;

// A pale dawn with pastel curtains over snow by day; a deep polar night over black ice at night.
const ART = {
  light: {
    sky: 'linear-gradient(180deg, #E4EAFA 0%, #EEF1FC 55%, #F8F5FB 100%)',
    dawn: '255,205,184',
    hills: '#D5DCEC',
    trees: '#7F8DA9',
    ice: 'linear-gradient(180deg, #DEE6F3 0%, #EFF3FA 40%, #F8F9FD 100%)',
    ink: '#0B1020',
    ink2: '#3C4257',
    edge: `inset 0 1px 0 #FFFFFF, inset 0 0 0 1px ${WHITE(0.55)}, inset 0 -48px 64px -40px ${NAVY(0.07)}`,
    mint: '#5FD9A0',
    violet: '#A78DFA',
    cyan: '#7CC4FA',
    core: 88,
    bloom: 0.62,
  },
  night: {
    sky: 'radial-gradient(120% 80% at 50% 62%, #0C1A35, transparent 66%), linear-gradient(180deg, #080A1C 0%, #05060F 100%)',
    dawn: '255,150,120',
    hills: '#0D1730',
    trees: '#02040A',
    ice: 'linear-gradient(180deg, #0A1426 0%, #060A16 46%, #04060D 100%)',
    ink: '#FFFFFF',
    ink2: '#C3CBDD',
    edge: `inset 0 1px 0 ${WHITE(0.1)}, inset 0 0 0 1px ${WHITE(0.04)}`,
    mint: '',
    violet: '#8B6BFF',
    cyan: '#3FB8FF',
    core: 62,
    bloom: 0.5,
  },
} as const;
const OLED = { sky: '#000000', ice: '#000000', hills: '#070B14', trees: '#000000' };
const STARS: readonly TStar[] = [
  [26, 60, 2],
  [66, 28, 1.5],
  [108, 52, 2],
  [36, 104, 1.5],
  [216, 22, 1.5],
  [262, 40, 2],
  [304, 66, 1.5],
  [148, 18, 1.5],
  [238, 74, 1.5],
  [312, 112, 2],
  [178, 58, 1.5],
];
const STAR_COLOURS = ['#FFFFFF', '#CFE4FF', '#FFFFFF', '#E3DAFF'];

interface IRay {
  x: number;
  y: number;
  h: number;
  o: number;
}
interface IFold {
  n: number;
  // How far the ribbon doubles back on itself, and where its foot hangs.
  sway: number;
  turns: number;
  phase: number;
  foot: number;
  height: number;
}
// A ribbon of upright rays. Where it folds back the rays crowd together, which is what makes a real curtain bright.
const ribbon = ({ n, sway, turns, phase, foot, height }: IFold): IRay[] =>
  Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    const w = 2 * Math.PI * t;
    return {
      x: -60 + 452 * t + sway * Math.sin(w * turns + phase),
      y: foot + 13 * Math.sin(w * 1.2 + phase) + 6 * Math.sin(w * 2.9 + 1),
      h: height * (0.78 + 0.26 * Math.sin(w * 2.2 + phase) + 0.16 * Math.sin(i * 1.9) + 0.08 * Math.sin(i * 0.7)),
      o: 0.46 + 0.22 * Math.sin(i * 2.4) + 0.2 * Math.sin(w * 3.1 + phase),
    };
  });
const FRONT = ribbon({ n: 92, sway: 34, turns: 1.7, phase: 0.5, foot: 128, height: 104 });
const BACK = ribbon({ n: 76, sway: 42, turns: 1.3, phase: 2.6, foot: 92, height: 76 });
const RAY_W = 7;

// Spruce along the shore, tall at both sides and low in the middle.
const TREES = `M-4 ${SHORE + 1}${Array.from({ length: 58 }, (_, i) => {
  const x = -2 + i * 5.9;
  const side = Math.abs(x - 178) / 178;
  const h = 4 + 22 * side ** 2.2 + ((i * 37) % 7) * (0.5 + side);
  return `L${f1(x - 2.6)} ${SHORE - 2}L${f1(x)} ${f1(SHORE - h)}L${f1(x + 2.6)} ${SHORE - 2}`;
}).join('')}L${W + 6} ${SHORE + 1}Z`;
const HILLS = `M0 146C30 136 54 124 84 130C112 136 128 150 158 152C190 154 204 138 236 130C268 122 296 134 ${W} 128V${SHORE}H0Z`;

const mix = (c: string, pct: number, base: string): string => `color-mix(in srgb, ${c} ${pct}%, ${base})`;
const o2 = (n: number): number => Number(n.toFixed(2));
const bloom = (left: number, top: number, width: number, height: number, tilt: number): CSSProperties => ({
  position: 'absolute',
  left,
  top,
  width,
  height,
  borderRadius: '50%',
  transform: `rotate(${tilt}deg)`,
  filter: 'blur(22px)',
});

// Curtains of northern light over a frozen lake. They burn high at the start and sink toward dawn as the time runs out.
export default function Aurora({ m }: IDrawProps) {
  const id = `af-au${useId().replace(/[^a-zA-Z0-9_-]/gu, '')}`;
  const a = m.night ? ART.night : ART.light;
  const oled = m.theme === 'oled';
  const q = m.indef ? 1 : m.ringFrac;
  const lamp = m.night ? m.lamp : m.lampValue === m.t.lamp ? ART.light.mint : mix(m.lamp, 60, '#FFFFFF');
  // At rest the whole sky takes the colour of the state.
  const [near, high, far]: readonly [string, string, string] = m.multi
    ? [lamp, a.violet, a.cyan]
    : [m.accent, alpha(m.accent, 0x99), alpha(m.accent, 0x99)];
  const power = m.hollow ? 0.34 : 0.22 + 0.78 * q;
  const ribbons = [
    { key: 'b', rays: BACK, move: 'afx-drift2', foot: far, top: high, blur: 2.2, o: 0.75 },
    { key: 'f', rays: FRONT, move: 'afx-float', foot: near, top: high, blur: 1.1, o: 1 },
  ];
  return (
    <div className={PLATE} style={card(m, { background: oled ? OLED.sky : a.sky })}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: SHORE, overflow: 'hidden' }}>
        {m.night && (
          <div style={{ position: 'absolute', inset: 0, opacity: o2(1 - 0.6 * q) }}>
            <Stars pts={STARS} colors={STAR_COLOURS} step={0.7} />
          </div>
        )}
        <div
          className="af-tr"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: W,
            height: SHORE,
            opacity: o2(power),
            transformOrigin: `50% ${SHORE}px`,
            transform: `scaleY(${(0.5 + 0.5 * q).toFixed(3)})`,
          }}
        >
          <div className="afx-breath" style={{ position: 'absolute', inset: 0 }}>
            <div style={{ ...bloom(-30, 64, 250, 84, -9), background: near, opacity: a.bloom }} />
            <div style={{ ...bloom(140, 38, 240, 96, 8), background: near, opacity: a.bloom * 0.7 }} />
            <div style={{ ...bloom(40, -28, 280, 80, 4), background: high, opacity: a.bloom * 0.8 }} />
          </div>
          {ribbons.map((r) => (
            <div key={r.key} className={r.move} style={{ position: 'absolute', inset: 0, opacity: r.o }}>
              <svg
                className={D}
                style={{ position: 'absolute', left: 0, top: 0, filter: `blur(${r.blur}px)` }}
                width={W}
                height={SHORE}
                viewBox={`0 0 ${W} ${SHORE}`}
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id={`${id}${r.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" style={{ stopColor: r.top, stopOpacity: 0 }} />
                    <stop offset=".34" style={{ stopColor: r.top, stopOpacity: 0.3 }} />
                    <stop offset=".68" style={{ stopColor: r.foot, stopOpacity: 0.55 }} />
                    <stop offset=".92" style={{ stopColor: mix(r.foot, a.core, '#FFFFFF'), stopOpacity: 1 }} />
                    <stop offset="1" style={{ stopColor: r.foot, stopOpacity: 0 }} />
                  </linearGradient>
                </defs>
                <g fill={`url(#${id}${r.key})`}>
                  {r.rays.map((ray, i) => (
                    <rect
                      key={i}
                      x={f1(ray.x)}
                      y={f1(ray.y - ray.h)}
                      width={RAY_W}
                      height={f1(ray.h)}
                      opacity={ray.o.toFixed(2)}
                    />
                  ))}
                </g>
              </svg>
            </div>
          ))}
        </div>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: o2(m.multi || m.st === 'up' ? 1 - q : 0),
            background: `radial-gradient(260px 74px at 236px ${SHORE}px, rgba(${a.dawn},.75), transparent), linear-gradient(0deg, rgba(${a.dawn},.4), transparent 56%)`,
          }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: SHORE,
          width: W,
          height: H - SHORE,
          background: oled ? OLED.ice : a.ice,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: SHORE,
          width: W,
          height: 84,
          opacity: o2(power),
          background: `radial-gradient(150px 100% at 96px 0, ${alpha(near, m.night ? 0x59 : 0x66)}, transparent), radial-gradient(130px 86% at 244px 0, ${alpha(near, 0x40)}, transparent), radial-gradient(170px 100% at 190px 0, ${alpha(high, 0x33)}, transparent)`,
        }}
      />
      <svg
        style={{ position: 'absolute', left: 0, top: 0 }}
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${id}i`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={W} y2="0">
            <stop offset="0" style={{ stopColor: near, stopOpacity: 0 }} />
            <stop offset=".35" style={{ stopColor: near }} />
            <stop offset=".72" style={{ stopColor: near, stopOpacity: 0.6 }} />
            <stop offset="1" style={{ stopColor: near, stopOpacity: 0 }} />
          </linearGradient>
        </defs>
        <path d={HILLS} style={{ fill: oled ? OLED.hills : a.hills }} />
        <path d={HILLS} fill={`url(#${id}i)`} opacity={o2(0.16 * power)} />
        <path className={D} d={TREES} style={{ fill: oled ? OLED.trees : a.trees }} />
        <g className={D} transform={`matrix(1 0 0 -.55 0 ${f1(SHORE * 1.55)})`} opacity=".3">
          <path d={TREES} style={{ fill: oled ? OLED.trees : a.trees }} />
        </g>
        <path d={`M0 ${SHORE}.5H${W}`} strokeWidth="1" stroke={`url(#${id}i)`} opacity={o2(0.9 * power)} />
      </svg>
      <Status m={m} style={{ position: 'absolute', left: 0, top: 22, width: W }} />
      <div
        style={{
          position: 'absolute',
          left: 0,
          bottom: 20,
          width: W,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 5,
          color: a.ink,
        }}
      >
        <Reading
          m={m}
          play={crossFade}
          style={{
            fontFamily: DISPLAY,
            fontStretch: '125%',
            fontSize: fitSize(m.digits, 66, 292, 0.75),
            fontWeight: 300,
            letterSpacing: '-0.02em',
          }}
        />
        <EndLine m={m} px={14} style={{ color: a.ink2 }} />
      </div>
      <div style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', boxShadow: a.edge }} />
    </div>
  );
}
