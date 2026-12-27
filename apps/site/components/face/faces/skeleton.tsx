import { type CSSProperties, useId } from 'react';
import { BLACK, NAVY, type TThemed, WHITE } from '../art';
import { crossFade, fitSize, Reading } from '../change';
import { alpha, dash, f1, P, ticks } from '../geometry';
import { D, DISPLAY, EndLine, hand, type IDrawProps, Kicker, L, Svg } from '../kit';
import { band, Crystal, Lamp, snug } from './analog-dial';

const BRASS = ['#F7ECCB', '#CFB47C', '#8A6F3E'] as const;
const EDGE = ['#F2F5FA', '#8D97AB'] as const;
const CORE = ['#BCC4D2', '#5E677A'] as const;
const RUBY = ['#FF9AB0', '#D81B4F', '#6E0822'] as const;
const BLUED = ['#9DBBF5', '#3A5DAE', '#172A63'] as const;
const FLANGE: TThemed<readonly [string, string]> = {
  light: ['#FFFFFF', '#E1E4EC'],
  dark: ['#2B2F3B', '#11131A'],
  oled: ['#0B0D13', '#000000'],
};
// The base plate under the open movement, grained with perlage: overlapping rings of circular graining.
const GROUND: TThemed<CSSProperties> = {
  light: {
    background: `radial-gradient(circle, ${NAVY(0.045)} 0 2px, ${NAVY(0.015)} 4px, transparent 6.5px) 0 0 / 13px 13px, radial-gradient(circle, ${NAVY(0.03)} 0 2px, transparent 6px) 6.5px 6.5px / 13px 13px, radial-gradient(circle at 35% 25%, #FFFFFF, #E9EBF1 80%)`,
    boxShadow: `inset 0 3px 10px ${NAVY(0.14)}`,
  },
  dark: {
    background: `radial-gradient(circle, ${WHITE(0.06)} 0 2px, ${WHITE(0.02)} 4px, transparent 6.5px) 0 0 / 13px 13px, radial-gradient(circle, ${WHITE(0.04)} 0 2px, transparent 6px) 6.5px 6.5px / 13px 13px, radial-gradient(circle at 35% 25%, #1B1E27, #0A0B10 80%)`,
    boxShadow: `inset 0 3px 10px ${BLACK(0.55)}`,
  },
  oled: {
    background: `radial-gradient(circle, ${WHITE(0.03)} 0 2px, transparent 6px) 0 0 / 13px 13px, #000000`,
  },
};
const HAND = {
  light: 'linear-gradient(90deg, #A88B52 50%, #6E5630 50%)',
  night: 'linear-gradient(90deg, #FBF3DA 50%, #BFA36C 50%)',
};
const TICK = { light: '#7A6238', night: '#CFB47C' };
const DAUPHINE = 'polygon(50% 0, 100% 82%, 50% 100%, 0 82%)';
interface IBridge {
  top: string;
  base: string;
  stripe: string;
  bevel: readonly [string, string];
  well: string;
  coil: string;
}
// The plate that carries the reading, striped like a finished bridge, and the open drum of the mainspring.
const BRIDGE: TThemed<IBridge> = {
  light: {
    top: '#FFFFFF',
    base: '#D9DDE7',
    stripe: NAVY(0.035),
    bevel: ['#FFFFFF', '#98A1B3'],
    well: '#D5D9E3',
    coil: '#A3ABBC',
  },
  dark: {
    top: '#2C313D',
    base: '#0D0F15',
    stripe: WHITE(0.035),
    bevel: ['#E9EDF5', '#4C5466'],
    well: '#07080C',
    coil: '#3B4252',
  },
  oled: {
    top: '#0B0D12',
    base: '#000000',
    stripe: WHITE(0.02),
    bevel: ['#8A93A5', '#232833'],
    well: '#000000',
    coil: '#262C38',
  },
};

const circle = (cx: number, cy: number, r: number): string =>
  `M${f1(cx - r)} ${f1(cy)}A${r} ${r} 0 1 0 ${f1(cx + r)} ${f1(cy)}A${r} ${r} 0 1 0 ${f1(cx - r)} ${f1(cy)}Z`;

// A gear outline: n teeth of depth d on radius r around (cx, cy).
const gear = (cx: number, cy: number, r: number, n: number, d: number): string => {
  const step = 360 / n;
  let p = '';
  for (let i = 0; i < n; i++) {
    const a0 = i * step;
    const pts: readonly (readonly [number, number])[] = [
      [a0, r - d],
      [a0 + step * 0.18, r],
      [a0 + step * 0.5, r],
      [a0 + step * 0.68, r - d],
    ];
    pts.forEach(([deg, rr], j) => {
      const [x, y] = P(rr, deg, cx, cy);
      p += `${i === 0 && j === 0 ? 'M' : 'L'}${f1(x)} ${f1(y)}`;
    });
  }
  return `${p}Z`;
};

interface IWheel {
  cx: number;
  cy: number;
  rim: string;
  spokes: string;
  hub: number;
}
// A skeletonised wheel: the toothed rim cut out (even-odd), straight spokes to a hub.
const wheel = (cx: number, cy: number, r: number, n: number, d: number, arms: number, hub: number): IWheel => {
  const inner = r - d - 5;
  let spokes = '';
  for (let k = 0; k < arms; k++) {
    const deg = (k * 360) / arms + 15;
    const [ax, ay] = P(hub - 1, deg, cx, cy);
    const [bx, by] = P(inner + 1.5, deg, cx, cy);
    spokes += `M${f1(ax)} ${f1(ay)}L${f1(bx)} ${f1(by)}`;
  }
  return { cx, cy, rim: gear(cx, cy, r, n, d) + circle(cx, cy, inner), spokes, hub };
};
const WHEEL = wheel(206, 92, 28, 14, 6, 4, 7);
const PINION = wheel(248, 84, 19, 10, 5, 3, 5);

// A spiral from r0 out to r1, one point every 15°.
const spiral = (cx: number, cy: number, r0: number, r1: number, turns: number): string => {
  const n = Math.round(turns * 24);
  let d = '';
  for (let i = 0; i <= n; i++) {
    const [x, y] = P(r0 + ((r1 - r0) * i) / n, i * 15, cx, cy);
    d += `${i === 0 ? 'M' : 'L'}${f1(x)} ${f1(y)}`;
  }
  return d;
};

// The barrel: a toothed drum that holds the mainspring.
const SX = 128;
const SY = 116;
const BARREL = gear(SX, SY, 56, 30, 5) + circle(SX, SY, 45);
const SPRING = spiral(SX, SY, 9, 41, 6);

const BX = 228;
const BY = 152;
const BR = 31;
const HAIRSPRING = spiral(BX, BY, 4, 22, 5);
const ARMS = [30, 150, 270]
  .map((deg) => {
    const [ax, ay] = P(3, deg, BX, BY);
    const [bx, by] = P(BR - 1, deg, BX, BY);
    return `M${f1(ax)} ${f1(ay)}L${f1(bx)} ${f1(by)}`;
  })
  .join('');
const TIMING = Array.from({ length: 12 }, (_, i) => P(BR + 3, i * 30 + 15, BX, BY));

const COCKS = [
  { d: 'M206 92L166 62', w: 11 },
  { d: `M276 128Q258 158 ${BX} ${BY}`, w: 12 },
] as const;
const SCREWS = [
  [166, 62],
  [276, 128],
  [92, 222],
  [268, 222],
] as const;
const JEWELS = [
  [206, 92],
  [248, 84],
  [BX, BY],
] as const;
// The lower part of the dial, cut straight across under the pivot.
const PLATE = 'M71 191A115 115 0 0 0 289 191Z';

const RING = band(118, 134, 0, 360);
const MINOR = ticks(128, 132.5, 60, (i) => i % 5 !== 0);
const HOURS = ticks(121, 132.5, 12, (i) => i !== 0);
const TWELVE = ticks(121, 132.5, 360, (i) => i === 2 || i === 358);

// An open movement: the lit length of the mainspring is the time left, over a bridge that carries the reading.
export default function Skeleton({ m }: IDrawProps) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/gu, '');
  const u = (name: string): string => `af-sk-${name}${id}`;
  const url = (name: string): string => `url(#${u(name)})`;
  const k = m.night ? 'night' : 'light';
  const flange = FLANGE[m.theme];
  const br = BRIDGE[m.theme];
  const shade = m.night ? BLACK(0.55) : NAVY(0.22);
  // The shadow sits on the turning hand and the dauphine cut on its blade, so the cut cannot clip the shadow away.
  const lift = { filter: `drop-shadow(1px 4px 3px ${m.night ? BLACK(0.6) : NAVY(0.32)})` };
  const blade = <span style={{ position: 'absolute', inset: 0, background: HAND[k], clipPath: DAUPHINE }} />;
  const wound = m.indef ? 1 : m.ringFrac;
  const wheelArt = (w: IWheel, fill: string, cls: string, spoke: number) => (
    <g className={cls} data-svg-origin={`${String(w.cx)} ${String(w.cy)}`}>
      <path d={w.rim} fillRule="evenodd" fill={fill} />
      <path d={w.spokes} fill="none" stroke={fill} strokeWidth={spoke} />
      <circle cx={w.cx} cy={w.cy} r={w.hub} fill={fill} />
    </g>
  );
  const screw = ([x, y]: readonly [number, number]) => (
    <g key={`${String(x)}-${String(y)}`}>
      <circle cx={x} cy={y} r="3.8" fill={url('blued')} />
      <path
        d={`M${f1(x - 2.5)} ${f1(y - 1)}L${f1(x + 2.5)} ${f1(y + 1)}`}
        strokeWidth="1"
        strokeLinecap="round"
        style={{ stroke: BLUED[2] }}
      />
    </g>
  );
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: 46,
          top: 21,
          width: 268,
          height: 268,
          borderRadius: '50%',
          ...GROUND[m.theme],
        }}
      />
      <Svg>
        <defs>
          <linearGradient id={u('brass')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: BRASS[0] }} />
            <stop offset=".5" style={{ stopColor: BRASS[1] }} />
            <stop offset="1" style={{ stopColor: BRASS[2] }} />
          </linearGradient>
          <linearGradient id={u('steel')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: EDGE[0] }} />
            <stop offset="1" style={{ stopColor: EDGE[1] }} />
          </linearGradient>
          <linearGradient id={u('core')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: CORE[0] }} />
            <stop offset="1" style={{ stopColor: CORE[1] }} />
          </linearGradient>
          <linearGradient id={u('flange')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: flange[0] }} />
            <stop offset="1" style={{ stopColor: flange[1] }} />
          </linearGradient>
          <radialGradient id={u('ruby')} cx=".35" cy=".35" r=".75">
            <stop offset="0" style={{ stopColor: RUBY[0] }} />
            <stop offset=".45" style={{ stopColor: RUBY[1] }} />
            <stop offset="1" style={{ stopColor: RUBY[2] }} />
          </radialGradient>
          <linearGradient id={u('plate')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: br.top }} />
            <stop offset="1" style={{ stopColor: br.base }} />
          </linearGradient>
          <linearGradient id={u('bevel')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: br.bevel[0] }} />
            <stop offset="1" style={{ stopColor: br.bevel[1] }} />
          </linearGradient>
          <pattern id={u('stripe')} width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
            <rect width="11" height="22" style={{ fill: br.stripe }} />
          </pattern>
          <radialGradient id={u('blued')} cx=".35" cy=".35" r=".75">
            <stop offset="0" style={{ stopColor: BLUED[0] }} />
            <stop offset=".5" style={{ stopColor: BLUED[1] }} />
            <stop offset="1" style={{ stopColor: BLUED[2] }} />
          </radialGradient>
        </defs>
        <g opacity={m.theme === 'oled' ? 0.82 : 1}>
          {wheelArt(PINION, url('steel'), 'afx-spin', 2.6)}
          {wheelArt(WHEEL, url('steel'), 'afx-spinR', 3)}
          <circle cx={SX + 2} cy={SY + 4} r="55" style={{ fill: shade }} />
          <circle cx={SX} cy={SY} r="47" style={{ fill: br.well }} />
          <g className="afx-spinS" data-svg-origin={`${String(SX)} ${String(SY)}`}>
            <path d={BARREL} fillRule="evenodd" fill={url('brass')} />
          </g>
          <circle cx={SX} cy={SY} r="45.5" fill="none" strokeWidth="1" style={{ stroke: BRASS[2] }} />
          <path d={SPRING} fill="none" strokeWidth="1.8" style={{ stroke: br.coil }} />
          {m.night && (
            <path
              className={`${D} af-tr`}
              d={SPRING}
              pathLength={100}
              fill="none"
              strokeWidth="6"
              strokeDasharray={dash(100, wound)}
              style={{ stroke: alpha(m.accent, 0x2e) }}
            />
          )}
          <path
            className="af-tr"
            d={SPRING}
            pathLength={100}
            fill="none"
            strokeWidth="3"
            strokeDasharray={dash(100, wound)}
            style={{ stroke: m.accent }}
          />
          <circle cx={SX} cy={SY} r="9" fill={url('brass')} />
          <circle cx={SX} cy={SY} r="4.4" fill={url('blued')} />
          <circle cx={BX + 2} cy={BY + 4} r={BR} fill="none" strokeWidth="5" style={{ stroke: shade }} />
          <path
            className={D}
            d={HAIRSPRING}
            fill="none"
            strokeWidth=".9"
            opacity=".85"
            style={{ stroke: m.night ? EDGE[0] : CORE[1] }}
          />
          <g className="afx-wobble" data-svg-origin={`${String(BX)} ${String(BY)}`}>
            <circle cx={BX} cy={BY} r={BR} fill="none" stroke={url('brass')} strokeWidth="4.5" />
            <path d={ARMS} fill="none" stroke={url('brass')} strokeWidth="2.4" strokeLinecap="round" />
            <g className={D}>
              {TIMING.map(([x, y], i) => (
                <circle key={i} cx={f1(x)} cy={f1(y)} r="1.8" fill={url('brass')} />
              ))}
            </g>
          </g>
          {COCKS.map((b) => (
            <g key={b.d} fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d={b.d} transform="translate(2 4)" strokeWidth={b.w + 1} style={{ stroke: shade }} />
              <path d={b.d} stroke={url('steel')} strokeWidth={b.w} />
              <path d={b.d} stroke={url('core')} strokeWidth={b.w - 3} />
            </g>
          ))}
          <g className={D}>{SCREWS.slice(0, 2).map(screw)}</g>
          {JEWELS.map(([x, y]) => (
            <g key={`${String(x)}-${String(y)}`}>
              <circle cx={x} cy={y} r="5.4" fill={url('steel')} />
              <circle cx={x} cy={y} r="3.5" fill={url('ruby')} />
              <circle className={D} cx={f1(x - 1.2)} cy={f1(y - 1.3)} r=".9" fill={WHITE(0.85)} />
            </g>
          ))}
        </g>
        <path d={RING} fill={url('flange')} />
        <g fill="none" strokeWidth="1" style={{ stroke: m.t.line }}>
          <circle cx="180" cy="155" r="118" />
          <circle cx="180" cy="155" r="134" />
        </g>
        <path className={D} d={MINOR} strokeWidth="1" opacity=".7" style={{ stroke: TICK[k] }} />
        <path d={HOURS} strokeWidth="2.6" style={{ stroke: TICK[k] }} />
        <path d={TWELVE} strokeWidth="2.2" style={{ stroke: TICK[k] }} />
      </Svg>
      <div className="afx-h" style={hand(70, 0, 13, m.hourDeg, m.hourDeg0, 'none', lift)}>
        {blade}
      </div>
      <div className="afx-m" style={hand(112, 0, 10, m.minDeg, m.minDeg0, 'none', lift)}>
        {blade}
      </div>
      <div className="afx-s" style={hand(120, 26, 2, m.secDeg, m.secDeg0, m.accent)}>
        <span
          style={{
            position: 'absolute',
            left: -3,
            top: 130,
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: m.accent,
          }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 172,
          top: 147,
          width: 16,
          height: 16,
          borderRadius: '50%',
          background: `radial-gradient(circle at 35% 30%, #FFF6DC, ${BRASS[1]} 55%, #7A6238)`,
          boxShadow: `0 2px 4px ${BLACK(0.5)}`,
        }}
      />
      <Svg>
        <path
          d={PLATE}
          transform="translate(0 -4)"
          strokeWidth="7"
          strokeLinejoin="round"
          style={{ fill: shade, stroke: shade }}
        />
        <path d={PLATE} strokeWidth="6" strokeLinejoin="round" fill={url('bevel')} stroke={url('bevel')} />
        <path d={PLATE} strokeWidth="3" strokeLinejoin="round" fill={url('plate')} stroke={url('plate')} />
        <path className={D} d={PLATE} fill={url('stripe')} />
        <g className={D}>{SCREWS.slice(2).map(screw)}</g>
      </Svg>
      <div
        style={{
          position: 'absolute',
          left: 80,
          top: 193,
          width: 200,
          height: 72,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: m.LMIN > 0 ? 0 : 2,
        }}
      >
        <span className={L} style={{ display: 'flex', alignItems: 'center', gap: 7, whiteSpace: 'nowrap' }}>
          <Lamp m={m} size={7} />
          <Kicker m={m} style={snug(m)} />
        </span>
        <EndLine m={m} brief px={12} style={{ color: m.t.ink, lineHeight: 1.1, textAlign: 'center' }} />
        <Reading
          m={m}
          play={crossFade}
          style={{
            fontFamily: DISPLAY,
            fontSize: m.LMIN > 0 ? fitSize(m.digits, 30, 96, 0.59) : fitSize(m.digits, 40, 118, 0.59),
            fontWeight: 700,
            letterSpacing: '-0.03em',
          }}
        />
      </div>
      <Crystal m={m} />
    </>
  );
}
