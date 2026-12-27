import { useId } from 'react';
import { NAVY, WHITE } from '../art';
import { crossFade, fitSize, moves, parts, Status, Swap } from '../change';
import { SERIF } from '../fonts';
import { f1 } from '../geometry';
import { card, D, EndLine, type IDrawProps, L, lmin, MONO, PLATE, Stars, type TStar } from '../kit';

// A chalk moon in a pale blue morning by day; a warm full moon that hides the stars at night.
const ART = {
  light: {
    sky: 'radial-gradient(120% 90% at 30% 118%, rgba(255,226,214,.75), transparent 60%), linear-gradient(200deg, #C2D5F0 0%, #DDE8F7 52%, #EFF3FA 100%)',
    ink: '#0B1020',
    ink2: '#3F475C',
    // By day the unlit side is almost the sky itself, as the real daytime moon is.
    dark: ['rgba(120,140,180,.16)', 'rgba(120,140,180,.07)'],
    edge: NAVY(0.14),
    lit: ['#FFFFFF', '#F6F8FC', '#DFE5F0'],
    mare: 'rgba(96,114,152,.30)',
    crater: 'rgba(80,96,130,.26)',
    ray: WHITE(0.8),
    terminator: 'rgba(70,86,122,.55)',
    glow: 'radial-gradient(closest-side, rgba(255,255,255,.9) 50%, rgba(255,255,255,.3) 72%, rgba(255,255,255,0))',
    wash: 'radial-gradient(300px 260px at 246px 122px, rgba(255,255,255,.5), transparent)',
    cloud: '#FFFFFF',
    cloudRim: '#FFFFFF',
  },
  night: {
    sky: 'radial-gradient(130% 80% at 40% 120%, rgba(74,92,150,.34), transparent 62%), linear-gradient(200deg, #161C30 0%, #0B0F1D 55%, #05070F 100%)',
    ink: '#FFFFFF',
    ink2: '#B9C2D6',
    // Earthshine: the unlit side keeps a faint blue-grey light reflected from the Earth.
    dark: ['rgba(150,170,220,.15)', 'rgba(150,170,220,.05)'],
    edge: WHITE(0.14),
    lit: ['#FFFDF6', '#EFE8D4', '#C6BB9E'],
    mare: 'rgba(84,72,48,.36)',
    crater: 'rgba(70,60,40,.32)',
    ray: 'rgba(255,253,244,.55)',
    terminator: 'rgba(28,24,16,.75)',
    glow: 'radial-gradient(closest-side, rgba(255,246,220,.42) 56%, rgba(255,246,220,.12) 76%, rgba(255,246,220,0))',
    wash: 'radial-gradient(330px 280px at 246px 122px, rgba(255,240,205,.2), rgba(180,190,230,.07) 60%, transparent)',
    cloud: '#12182B',
    cloudRim: '#F2E8CC',
  },
};
// True black around the moonlight on OLED.
const OLED_SKY = '#000000';
const STARS: readonly TStar[] = [
  [112, 60, 2],
  [138, 28, 3],
  [84, 76, 1.5],
  [160, 46, 1.5],
  [304, 20, 2],
  [322, 40, 1.5],
  [18, 72, 2],
  [13, 150, 1.5],
  [18, 214, 2],
  [142, 210, 1.5],
  [152, 232, 2],
  [178, 246, 3],
  [214, 240, 1.5],
  [206, 264, 2],
  [262, 246, 2],
  [302, 236, 3],
  [316, 258, 1.5],
];
const FAINT: readonly TStar[] = [
  [100, 30, 1.5],
  [128, 82, 1.5],
  [186, 26, 1.5],
  [150, 66, 1.5],
  [12, 108, 1.5],
  [20, 180, 1.5],
  [164, 262, 1.5],
  [236, 262, 1.5],
  [284, 254, 1.5],
  [192, 224, 1.5],
];
const STAR_COLOURS = ['#FFFFFF', '#A9D0FF', '#D9CCFF', '#FFFFFF', '#FFE3C4'];

// The disc is worked out at MR about MCX, MCY and drawn SCALE times larger about (AT_X, AT_Y) on the card.
const MR = 56;
const MCX = 180;
const MCY = 104;
const SCALE = 1.75;
const AT_X = 246;
const AT_Y = 122;
const BIG = MR * SCALE;
const PLACE = `translate(${AT_X} ${AT_Y}) scale(${SCALE}) translate(${-MCX} ${-MCY})`;

// The dark seas, as offsets from the moon's centre in moon radii: [x, y, rx, ry].
const MARIA: readonly (readonly [number, number, number, number])[] = [
  [-0.36, -0.3, 0.26, 0.22],
  [0.12, -0.3, 0.17, 0.16],
  [0.26, -0.04, 0.22, 0.17],
  [0.6, -0.22, 0.12, 0.11],
  [0.46, 0.24, 0.13, 0.17],
  [-0.58, 0.04, 0.24, 0.38],
  [-0.16, 0.4, 0.2, 0.13],
];
const mx = (u: number): number => MCX + u * MR;
const my = (v: number): number => MCY + v * MR;
const halton = (i: number, b: number): number => {
  let f = 1;
  let r = 0;
  for (let n = i; n > 0; n = Math.floor(n / b)) {
    f /= b;
    r += f * (n % b);
  }
  return r;
};
// The named craters, then a scatter of small ones, thicker in the southern highlands: [x, y, r].
const CRATERS: readonly (readonly [number, number, number])[] = [
  [-0.1, 0.72, 0.07],
  [-0.38, -0.02, 0.06],
  [-0.18, -0.68, 0.05],
  [0.34, 0.5, 0.05],
  [0.06, 0.12, 0.04],
  ...Array.from({ length: 34 }, (_, i) => {
    const deg = 2 * Math.PI * halton(i + 1, 2);
    const far = 0.92 * Math.sqrt(halton(i + 1, 3));
    const south = Math.min(0.9, far * Math.sin(deg) * 0.8 + 0.16);
    return [far * Math.cos(deg), south, 0.014 + 0.024 * halton(i + 1, 5)] as const;
  }),
];
const disc = (x: number, y: number, r: number): string => {
  const d = r.toFixed(2);
  return `M${(x - r).toFixed(2)} ${y.toFixed(2)}a${d} ${d} 0 1 0 ${(2 * r).toFixed(2)} 0a${d} ${d} 0 1 0 ${(-2 * r).toFixed(2)} 0Z`;
};
// Light comes from the left: each crater is shaded on its near wall and lit on the far one.
const PITS = CRATERS.map(([u, v, r]) => disc(mx(u), my(v), r * MR)).join('');
const RIMS = CRATERS.map(([u, v, r]) => disc(mx(u) + r * MR * 0.3, my(v) + r * MR * 0.2, r * MR * 0.72)).join('');
// The bright rays thrown out around the southern crater.
const RAYS = [12, 48, 80, 118, 160, 205, 262, 300, 338]
  .map((deg, i) => {
    const q = (deg * Math.PI) / 180;
    const len = i % 2 ? 0.42 : 0.72;
    const [c, s] = [Math.cos(q), Math.sin(q)];
    return `M${f1(mx(-0.1 + 0.1 * c))} ${f1(my(0.72 + 0.1 * s))}L${f1(mx(-0.1 + len * c))} ${f1(my(0.72 + len * s))}`;
  })
  .join('');
// Two thin banks of cloud across the foot of the disc.
const WISPS = [
  'M120 186C160 176 196 184 232 178C268 172 306 178 348 172C322 188 286 188 250 192C206 196 158 196 120 186Z',
  'M168 206C200 199 232 204 262 199C292 195 318 200 344 197C318 209 286 210 254 212C222 214 192 213 168 206Z',
] as const;

// The terminator, south pole to north: it bulges toward the lit limb for a crescent and away from it once gibbous.
const towardNorth = (mk: number): string =>
  ` A${(MR * Math.abs(1 - 2 * mk)).toFixed(2)} ${MR} 0 0 ${mk < 0.5 ? 1 : 0} ${MCX} ${MCY - MR}`;
const terminator = (mk: number): string => (mk >= 0.995 || mk <= 0.005 ? '' : `M${MCX} ${MCY + MR}${towardNorth(mk)}`);

// The lit part, on the left limb as a waning moon is: a full disc, then a shrinking crescent as the session runs.
export function moonPath(mk: number): string {
  if (mk >= 0.995)
    return `M${MCX} ${MCY - MR} A${MR} ${MR} 0 1 1 ${MCX} ${MCY + MR} A${MR} ${MR} 0 1 1 ${MCX} ${MCY - MR} Z`;
  if (mk <= 0.005) return '';
  return `M${MCX} ${MCY - MR} A${MR} ${MR} 0 0 0 ${MCX} ${MCY + MR}${towardNorth(mk)} Z`;
}

// The moon wanes from full to new as the session runs down. Its light goes with it, and the stars come out.
export default function Moon({ m }: IDrawProps) {
  const id = `af-moon-${useId().replace(/[^a-zA-Z0-9_-]/gu, '')}`;
  const mk = m.indef ? 1 : m.ringFrac;
  const lit = moonPath(mk);
  const edge = terminator(mk);
  const a = m.night ? ART.night : ART.light;
  const on = moves(m);
  const { a: min, b: sec } = parts(m);
  // The brightest point slides toward the lit limb as the moon wanes, always up and to the left.
  const sunX = f1(MCX - MR * (0.15 + 0.75 * (1 - mk)));
  const moonlight = Number(mk.toFixed(2));
  return (
    <div className={PLATE} style={card(m, { background: m.theme === 'oled' ? OLED_SKY : a.sky })}>
      {m.night && (
        <>
          <div
            className={D}
            style={{
              position: 'absolute',
              left: -40,
              top: 150,
              width: 420,
              height: 90,
              transform: 'rotate(-24deg)',
              filter: 'blur(14px)',
              opacity: Number((0.9 * (1 - mk)).toFixed(2)),
              background:
                'radial-gradient(60% 50% at 40% 50%, rgba(170,180,255,.2), transparent), radial-gradient(40% 34% at 70% 46%, rgba(255,214,236,.14), transparent)',
            }}
          />
          <div style={{ position: 'absolute', inset: 0, opacity: Number((0.3 + 0.7 * (1 - mk)).toFixed(2)) }}>
            <Stars pts={STARS} colors={STAR_COLOURS} />
          </div>
          <div style={{ position: 'absolute', inset: 0, opacity: Number((1 - mk).toFixed(2)) }}>
            <Stars pts={FAINT} colors={STAR_COLOURS} step={0.7} />
          </div>
        </>
      )}
      <div style={{ position: 'absolute', inset: 0, background: a.wash, opacity: moonlight }} />
      <div
        style={{
          position: 'absolute',
          left: AT_X - BIG * 1.75,
          top: AT_Y - BIG * 1.75,
          width: BIG * 3.5,
          height: BIG * 3.5,
          opacity: moonlight,
        }}
      >
        <div
          className="afx-breath"
          style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: a.glow }}
        />
      </div>
      <svg
        style={{ position: 'absolute', left: 0, top: 0 }}
        width="332"
        height="282"
        viewBox="0 0 332 282"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`${id}l`} gradientUnits="userSpaceOnUse" cx={sunX} cy={MCY - 18} r={MR * 1.55}>
            <stop offset="0" style={{ stopColor: a.lit[0] }} />
            <stop offset=".55" style={{ stopColor: a.lit[1] }} />
            <stop offset="1" style={{ stopColor: a.lit[2] }} />
          </radialGradient>
          <radialGradient id={`${id}d`} gradientUnits="userSpaceOnUse" cx={MCX - 14} cy={MCY - 16} r={MR * 1.3}>
            <stop offset="0" style={{ stopColor: a.dark[0] }} />
            <stop offset="1" style={{ stopColor: a.dark[1] }} />
          </radialGradient>
          <radialGradient id={`${id}m`}>
            <stop offset="0" style={{ stopColor: a.mare }} />
            <stop offset=".6" style={{ stopColor: a.mare, stopOpacity: 0.7 }} />
            <stop offset="1" style={{ stopColor: a.mare, stopOpacity: 0 }} />
          </radialGradient>
          <linearGradient id={`${id}w`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" style={{ stopColor: a.cloud, stopOpacity: 0 }} />
            <stop offset=".4" style={{ stopColor: a.cloud, stopOpacity: 0.8 }} />
            <stop offset=".75" style={{ stopColor: a.cloud, stopOpacity: 0.6 }} />
            <stop offset="1" style={{ stopColor: a.cloud, stopOpacity: 0 }} />
          </linearGradient>
          <linearGradient id={`${id}q`} x1="0" y1="0" x2="1" y2="0">
            <stop offset=".1" style={{ stopColor: a.cloudRim, stopOpacity: 0 }} />
            <stop offset=".5" style={{ stopColor: a.cloudRim, stopOpacity: 0.7 }} />
            <stop offset=".95" style={{ stopColor: a.cloudRim, stopOpacity: 0 }} />
          </linearGradient>
          <filter
            id={`${id}s`}
            filterUnits="userSpaceOnUse"
            x={MCX - MR - 20}
            y={MCY - MR - 20}
            width={2 * MR + 40}
            height={2 * MR + 40}
          >
            <feGaussianBlur stdDeviation="4.5" />
          </filter>
          {lit && (
            <clipPath id={`${id}c`}>
              <path d={lit} />
            </clipPath>
          )}
        </defs>
        <g transform={PLACE}>
          <circle cx={MCX} cy={MCY} r={MR} strokeWidth=".6" style={{ fill: `url(#${id}d)`, stroke: a.edge }} />
          {lit && (
            <g clipPath={`url(#${id}c)`}>
              <rect x={MCX - MR} y={MCY - MR} width={2 * MR} height={2 * MR} fill={`url(#${id}l)`} />
              <g className={D}>
                {MARIA.map(([u, v, rx, ry], i) => (
                  <ellipse key={i} cx={mx(u)} cy={my(v)} rx={rx * MR} ry={ry * MR} fill={`url(#${id}m)`} />
                ))}
                <path
                  d={RAYS}
                  fill="none"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                  opacity=".6"
                  style={{ stroke: a.ray }}
                />
                <path d={PITS} style={{ fill: a.crater }} />
                <path d={RIMS} fill={`url(#${id}l)`} />
              </g>
              {edge && (
                <path d={edge} fill="none" strokeWidth="18" filter={`url(#${id}s)`} style={{ stroke: a.terminator }} />
              )}
            </g>
          )}
        </g>
        {m.hollow && (
          <circle
            cx={AT_X}
            cy={AT_Y}
            r={BIG + 7}
            fill="none"
            strokeWidth="2.5"
            strokeDasharray="3 8"
            strokeLinecap="round"
            style={{ stroke: m.accent }}
          />
        )}
        <g className={D}>
          {WISPS.map((d) => (
            <g key={d}>
              <path d={d} fill={`url(#${id}w)`} />
              <path d={d} fill="none" strokeWidth=".8" stroke={`url(#${id}q)`} opacity={moonlight} />
            </g>
          ))}
        </g>
      </svg>
      <Status m={m} style={{ position: 'absolute', left: 28, top: 24, justifyContent: 'flex-start' }} />
      <div
        style={{
          position: 'absolute',
          left: 26,
          top: 86,
          width: 120,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: 4,
          lineHeight: 1,
          fontFamily: SERIF,
          fontVariantNumeric: 'tabular-nums lining-nums',
          color: a.ink,
        }}
      >
        <Swap
          v={min}
          on={on}
          play={crossFade}
          style={{ fontSize: fitSize(min, 88, 114), fontWeight: 300, letterSpacing: '-0.03em' }}
        />
        {sec && (
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 46 }}>
            <span style={{ width: 14, height: 2, borderRadius: 1, background: m.accent }} />
            <Swap v={sec} on={on} play={crossFade} style={{ letterSpacing: '-0.02em', color: a.ink }} />
          </span>
        )}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 28,
          bottom: 22,
          width: 276,
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <EndLine m={m} px={14} style={{ color: a.ink2 }} />
        {!m.indef && m.st !== 'idle' && (
          <span className={L} style={{ fontFamily: MONO, fontSize: lmin(12), color: a.ink2 }}>
            {m.pctLabel}
          </span>
        )}
      </div>
    </div>
  );
}
