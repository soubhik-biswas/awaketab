import { Fragment, useId } from 'react';
import { BLACK, NAVY, type TThemed, WHITE } from '../art';
import { EASE_OUT, fitSize, Reading, Status, type TPlay } from '../change';
import { arc, f1 } from '../geometry';
import { D, DISPLAY, type IDrawProps, L, lmin, MONO, Svg } from '../kit';

// One piece of blown glass: two globes about y 84 and 226 on the axis CX, meeting in a neck at 155.
const CX = 94;
const R = 68;
const UP_Y = 84;
const LOW_Y = 226;
const NECK = 155;
const FOOT = 294;

type TPt = readonly [number, number];
type TCurve = readonly [TPt, TPt, TPt, TPt];
// The upper globe's right side from pole to neck, as [distance from the axis, y], drawn t inside the glass.
const profile = (t: number): readonly [TCurve, TCurve, TCurve] => [
  [
    [0, 16 + t],
    [37.5 - 0.55 * t, 16 + t],
    [R - t, 46.5 + 0.45 * t],
    [R - t, UP_Y],
  ],
  [
    [R - t, UP_Y],
    [R - t, 121 - 0.45 * t],
    [38 - 0.5 * t, 131 - 0.8 * t],
    [15 - 0.6 * t, 143 - 0.7 * t],
  ],
  [
    [15 - 0.6 * t, 143 - 0.7 * t],
    [8 - 0.5 * t, 147 - 0.5 * t],
    [4.6 - 0.4 * t, 150],
    [4.6 - 0.4 * t, NECK],
  ],
];
// The outline, mirrored left to right and then top to bottom.
const outline = (t: number): string => {
  const right = profile(t);
  const at = ([c, y]: TPt, sx: number, low: boolean): string => `${f1(CX + sx * c)} ${f1(low ? 310 - y : y)}`;
  const down = (sx: number, low: boolean): string =>
    right.map(([, b, c, d]) => `C${at(b, sx, low)} ${at(c, sx, low)} ${at(d, sx, low)}`).join('');
  const up = (sx: number, low: boolean): string =>
    Array.from(right)
      .reverse()
      .map(([a, b, c]) => `C${at(c, sx, low)} ${at(b, sx, low)} ${at(a, sx, low)}`)
      .join('');
  return `M${f1(CX)} ${f1(16 + t)}${down(1, false)}${up(1, true)}${down(-1, true)}${up(-1, false)}Z`;
};
const OUTER = outline(0);
const INNER = outline(4);

const bez = (a: number, b: number, c: number, d: number, t: number): number =>
  (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;
const sample = ([a, b, c, d]: TCurve): TPt[] =>
  Array.from({ length: 101 }, (_, i) => [bez(a[0], b[0], c[0], d[0], i / 100), bez(a[1], b[1], c[1], d[1], i / 100)]);
const yAt = (pts: readonly TPt[], x: number, none: number): number => {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if (!a || !b || a[0] === b[0]) continue;
    if (x >= Math.min(a[0], b[0]) && x <= Math.max(a[0], b[0]))
      return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  }
  return none;
};
const [DOME, SIDE, THROAT] = profile(4);
const ROOF = sample(DOME);
const FLOOR = [...sample(SIDE), ...sample(THROAT)];
// One column per pixel out from the axis: the upper globe's roof and floor there. The lower one is its mirror.
const COLS = Array.from({ length: R - 4 }, (_, i) => ({
  c: i + 0.5,
  roof: yAt(ROOF, i + 0.5, UP_Y),
  floor: yAt(FLOOR, i + 0.5, i < 8 ? NECK : UP_Y),
}));
// The sand left opens in a funnel over the neck; the sand fallen stands in a cone with a rounded tip.
const funnel = (c: number, y: number, dip: number): number => y + dip * Math.max(0, 1 - c / 40) ** 2;
const cone = (c: number, tip: number): number => tip + 0.52 * (Math.sqrt(c * c + 49) - 7);
const topArea = (y: number, dip: number): number =>
  COLS.reduce((n, k) => n + Math.max(0, k.floor - Math.max(k.roof, funnel(k.c, y, dip))), 0);
const pileArea = (tip: number): number =>
  COLS.reduce((n, k) => n + Math.max(0, 310 - k.roof - Math.max(310 - k.floor, cone(k.c, tip))), 0);
// The value between lo and hi at which a falling function comes down to target.
const solve = (f: (v: number) => number, target: number, lo: number, hi: number): number => {
  let a = lo;
  let b = hi;
  for (let i = 0; i < 24; i++) {
    const mid = (a + b) / 2;
    if (f(mid) > target) a = mid;
    else b = mid;
  }
  return (a + b) / 2;
};
const FULL_Y = 56;
const FULL = topArea(FULL_Y, 0);
// The funnel deepens as the globe empties and flattens again over the last grains in the throat.
const dipOf = (ft: number): number => (ft >= 1 ? 0 : Math.min(20, 7 + 18 * (1 - ft)) * Math.min(1, ft * 8));
// A surface drawn across the glass, from the left wall to the right.
const surface = (f: (c: number) => number): string =>
  Array.from({ length: 47 }, (_, i) => (i - 23) * 3)
    .map((dx, i) => `${i ? 'L' : 'M'}${CX + dx} ${f1(f(Math.abs(dx)))}`)
    .join('');

const halton = (i: number, b: number): number => {
  let f = 1;
  let r = 0;
  for (let n = i; n > 0; n = Math.floor(n / b)) {
    f /= b;
    r += f * (n % b);
  }
  return r;
};
// Loose grains, scattered evenly but never in rows.
const grains = (from: number, n: number, r: number): string =>
  Array.from({ length: n }, (_, i) => {
    const x = CX - R + 2 * R * halton(from + i, 2);
    const y = 20 + 270 * halton(from + i, 3);
    return `M${f1(x)} ${f1(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  }).join('');
const DARK_GRAINS = grains(1, 110, 0.6);
const LIGHT_GRAINS = grains(111, 90, 0.5);
// Grains bouncing off the tip where the stream lands: [dx, dy above the tip, radius].
const SPRAY = [
  [-6, 3, 0.9],
  [5, 2, 0.8],
  [-2, 7, 0.7],
  [8, 6, 0.6],
] as const;

interface IGlass {
  body: string;
  rim: string;
  edge: string;
  shine: number;
  round: string;
  table: string;
  glow: number;
}
const GLASS: TThemed<IGlass> = {
  light: {
    body: NAVY(0.03),
    rim: NAVY(0.16),
    edge: NAVY(0.34),
    shine: 0.95,
    round: NAVY(0.24),
    table: NAVY(0.2),
    glow: 0.16,
  },
  dark: {
    body: WHITE(0.03),
    rim: 'rgba(200,216,255,.2)',
    edge: 'rgba(220,230,255,.42)',
    shine: 0.5,
    round: BLACK(0.42),
    table: BLACK(0.6),
    glow: 0.34,
  },
  oled: {
    body: WHITE(0.02),
    rim: 'rgba(200,216,255,.17)',
    edge: 'rgba(220,230,255,.38)',
    shine: 0.46,
    round: BLACK(0.46),
    table: BLACK(0),
    glow: 0.3,
  },
};

const mix = (c: string, pct: number, base: string): string => `color-mix(in srgb, ${c} ${pct}%, ${base})`;

// Each figure drops out of the line like the sand, and the next one falls into its place.
const fall: TPlay = (now, old) => {
  const o = { duration: 520, easing: EASE_OUT };
  now.animate(
    [
      { transform: 'translateY(-45%)', opacity: 0 },
      { transform: 'translateY(0)', opacity: 1 },
    ],
    o,
  );
  old.animate(
    [
      { transform: 'translateY(0)', opacity: 1 },
      { transform: 'translateY(55%)', opacity: 0 },
    ],
    o,
  );
};

// The sand is light: it runs from one globe to the other, and its glow goes down with it to the table.
export default function Hourglass({ m }: IDrawProps) {
  const id = `af-hg${useId().replace(/[^a-zA-Z0-9_-]/gu, '')}`;
  const { theme, night } = m;
  const g = GLASS[theme];
  const ft = m.indef ? 1 : m.ringFrac;
  const hi = m.heat(ft);
  const dip = dipOf(ft);
  // Levels are solved by area, so the sand shown in each globe is the share of time it stands for.
  const topY = ft >= 1 ? FULL_Y : solve((v) => topArea(v, dip), ft * FULL, 20, NECK);
  const tip = solve(pileArea, (1 - ft) * FULL, NECK, 300);
  const topEdge = surface((c) => funnel(c, topY, dip));
  const pileEdge = surface((c) => cone(c, tip));
  const above = ft > 0.004;
  const below = ft < 0.996;
  const flowing = m.awake && !m.indef && above && below;
  const crest = mix(hi, night ? 45 : 60, '#FFFFFF');
  const sand = [
    { on: above, edge: topEdge, foot: NECK },
    { on: below, edge: pileEdge, foot: FOOT },
  ];
  const glows = [
    { cy: UP_Y + 14, o: g.glow * ft },
    { cy: LOW_Y + 26, o: g.glow * (1 - ft) },
  ];
  // The end line breaks only between its phrases, never inside a time.
  const phrases = m.endLine.split(' · ');
  return (
    <>
      <Svg>
        <defs>
          <clipPath id={`${id}c`}>
            <path d={INNER} />
          </clipPath>
          <radialGradient id={`${id}g`}>
            <stop offset="0" style={{ stopColor: hi }} />
            <stop offset=".5" style={{ stopColor: hi, stopOpacity: 0.36 }} />
            <stop offset="1" style={{ stopColor: hi, stopOpacity: 0 }} />
          </radialGradient>
          <radialGradient id={`${id}t`}>
            <stop offset="0" style={{ stopColor: g.table }} />
            <stop offset="1" style={{ stopColor: g.table, stopOpacity: 0 }} />
          </radialGradient>
          <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: mix(hi, 74, '#FFFFFF') }} />
            <stop offset=".3" style={{ stopColor: hi }} />
            <stop offset="1" style={{ stopColor: mix(hi, night ? 58 : 76, '#000000') }} />
          </linearGradient>
          <linearGradient id={`${id}r`} gradientUnits="userSpaceOnUse" x1={CX - R} y1="0" x2={CX + R} y2="0">
            <stop offset="0" style={{ stopColor: g.round }} />
            <stop offset=".34" style={{ stopColor: g.round, stopOpacity: 0 }} />
            <stop offset=".58" style={{ stopColor: g.round, stopOpacity: 0 }} />
            <stop offset="1" style={{ stopColor: g.round }} />
          </linearGradient>
          <radialGradient id={`${id}e`}>
            <stop offset=".74" style={{ stopColor: g.rim, stopOpacity: 0 }} />
            <stop offset=".93" style={{ stopColor: g.rim, stopOpacity: 0.45 }} />
            <stop offset="1" style={{ stopColor: g.rim }} />
          </radialGradient>
        </defs>
        {glows.map(({ cy, o }) => (
          <circle key={cy} cx={CX} cy={cy} r="108" fill={`url(#${id}g)`} opacity={o.toFixed(3)} />
        ))}
        <ellipse cx={CX} cy={FOOT + 1} rx="74" ry="7" fill={`url(#${id}t)`} />
        <ellipse
          cx={CX}
          cy={FOOT + 2}
          rx="92"
          ry="11"
          fill={`url(#${id}g)`}
          opacity={((night ? 0.12 : 0.08) + (night ? 0.6 : 0.36) * (1 - ft)).toFixed(3)}
        />
        <path d={OUTER} style={{ fill: g.body }} />
        <g clipPath={`url(#${id}c)`}>
          {sand.map(
            ({ on, edge, foot }) =>
              on && (
                <g key={foot}>
                  <path d={`${edge}V${foot}H${CX - 69}Z`} fill={`url(#${id}s)`} />
                  <path d={`${edge}V${foot}H${CX - 69}Z`} fill={`url(#${id}r)`} />
                  <clipPath id={`${id}${foot}`}>
                    <path d={`${edge}V${foot}H${CX - 69}Z`} />
                  </clipPath>
                  <g className={D} clipPath={`url(#${id}${foot})`}>
                    <path d={DARK_GRAINS} fill={BLACK(0.3)} />
                    <path d={LIGHT_GRAINS} fill={WHITE(0.5)} />
                  </g>
                  <path d={edge} fill="none" strokeWidth="1.6" strokeLinejoin="round" style={{ stroke: crest }} />
                </g>
              ),
          )}
          {flowing && (
            <>
              <path
                d={`M${CX} ${NECK - 4}V${f1(tip + 1)}`}
                strokeWidth="5"
                strokeLinecap="round"
                opacity=".22"
                style={{ stroke: hi }}
              />
              <path d={`M${CX} ${NECK - 4}V${f1(tip + 1)}`} strokeWidth="1.4" opacity=".7" style={{ stroke: hi }} />
              <path
                className="afx-stream"
                d={`M${CX} ${NECK - 4}V${f1(tip + 1)}`}
                strokeWidth="2.2"
                strokeDasharray="1.8 4.2"
                style={{ stroke: crest }}
              />
              <g className={D}>
                {SPRAY.map(([dx, dy, r], i) => (
                  <circle
                    key={dx}
                    className="afx-twinkle"
                    data-delay={(i * 0.6).toFixed(1)}
                    cx={CX + dx}
                    cy={f1(tip - dy)}
                    r={r}
                    style={{ fill: crest }}
                  />
                ))}
              </g>
            </>
          )}
        </g>
        <circle cx={CX} cy={UP_Y} r={R} fill={`url(#${id}e)`} />
        <circle cx={CX} cy={LOW_Y} r={R} fill={`url(#${id}e)`} />
        <path d={OUTER} fill="none" strokeWidth="1.5" style={{ stroke: g.edge }} />
        <path
          d={`M${CX - 7} ${NECK - 1.5}Q${CX} ${NECK + 1.5} ${CX + 7} ${NECK - 1.5}`}
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          style={{ stroke: g.edge }}
        />
        <g fill="none" strokeLinecap="round" stroke="#FFFFFF">
          <path d={arc(57, 286, 326, CX, UP_Y)} strokeWidth="5" opacity={g.shine} />
          <path d={arc(57, 333, 338, CX, UP_Y)} strokeWidth="5" opacity={g.shine * 0.8} />
          <path d={arc(58, 284, 312, CX, LOW_Y)} strokeWidth="4" opacity={g.shine * 0.7} />
          <g className={D}>
            <path d={arc(61, 98, 140, CX, UP_Y)} strokeWidth="1.6" opacity={g.shine * 0.55} />
            <path d={arc(61, 92, 146, CX, LOW_Y)} strokeWidth="1.6" opacity={g.shine * 0.55} />
          </g>
        </g>
      </Svg>
      <div
        style={{
          position: 'absolute',
          left: 182,
          top: 0,
          width: 174,
          height: 310,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          justifyContent: 'center',
          gap: 8,
        }}
      >
        <Status m={m} style={{ justifyContent: 'flex-start' }} />
        <Reading
          m={m}
          play={fall}
          style={{
            fontFamily: DISPLAY,
            fontStretch: '75%',
            fontSize: fitSize(m.digits, 76, 170, 0.5),
            fontWeight: 600,
            letterSpacing: '-0.02em',
          }}
        />
        <span className={L} style={{ fontSize: lmin(14), color: m.t.ink2 }}>
          {phrases.map((p, i) => (
            <Fragment key={p}>
              {i > 0 && ' '}
              <span style={{ whiteSpace: 'nowrap' }}>{i < phrases.length - 1 ? `${p} ·` : p}</span>
            </Fragment>
          ))}
        </span>
        {!m.indef && (
          <span className={L} style={{ fontFamily: MONO, fontSize: lmin(12), color: m.heatT(ft) }}>
            {m.pctLabel}
          </span>
        )}
      </div>
    </>
  );
}
