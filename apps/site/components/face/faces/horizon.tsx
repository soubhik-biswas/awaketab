import { useId } from 'react';
import { CARD_SHADOW, type TThemed, WHITE } from '../art';
import { crossFade, fitSize, Reading, Status } from '../change';
import { alpha, f1 } from '../geometry';
import { D, DISPLAY, EndLine, type IDrawProps, PLATE, Stars, type TStar } from '../kit';

// A lake at 164 on the 320 × 300 card. The sun starts high over the gap in the ridges and is wholly under at the end.
const W = 320;
const H = 300;
const SHORE = 164;
const SUN_R = 34;
const SUN_X = 222;
const SUN_TOP = 58;
const TRAVEL = SHORE + SUN_R + 2 - SUN_TOP;

const STARS: readonly TStar[] = [
  [150, 18, 2],
  [184, 44, 1.5],
  [120, 56, 2],
  [36, 62, 1.5],
  [246, 30, 2],
  [292, 20, 1.5],
  [204, 82, 1.5],
  [300, 74, 2],
  [160, 92, 1.5],
];
interface IArt {
  high: string;
  dusk: string;
  lake: string;
  far: string;
  near: string;
  cloud: string;
}
const ART: TThemed<IArt> = {
  light: {
    high: 'linear-gradient(180deg, #C3D9F3 0%, #DDEAF8 55%, #F4F7F5 100%)',
    dusk: 'linear-gradient(180deg, #C8CDE8 0%, #DCD0E6 52%, #F3DCD8 100%)',
    lake: 'linear-gradient(180deg, #CFDAEA 0%, #E6ECF5 34%, #F4F6FA 100%)',
    far: '#B1BDD6',
    near: '#8C9ABD',
    cloud: WHITE(0.75),
  },
  dark: {
    high: 'linear-gradient(180deg, #0A1C38 0%, #123A54 58%, #256570 100%)',
    dusk: 'linear-gradient(180deg, #04060F 0%, #0B1030 46%, #2A2050 82%, #4C2C5E 100%)',
    lake: 'linear-gradient(180deg, #14284A 0%, #0A1226 38%, #060A16 100%)',
    far: '#1A2A4B',
    near: '#0D162C',
    cloud: 'rgba(16,24,50,.55)',
  },
  oled: {
    high: 'linear-gradient(180deg, #000000 0%, #03111A 60%, #0A2A31 100%)',
    dusk: 'linear-gradient(180deg, #000000 45%, #0B0818 80%, #1C0F27 100%)',
    lake: '#000000',
    far: '#090F1A',
    near: '#04060B',
    cloud: 'rgba(4,8,16,.7)',
  },
};

interface IRidge {
  line: string;
  body: string;
  facets: string;
}
const ridge = (left: string, right: string, facets: string): IRidge => ({
  line: `M${left}M${right}`,
  body: `M${left}L0 ${SHORE}ZM${right}L${W} ${SHORE}Z`,
  facets,
});
// Two ranges on each side leave a gap for the sun; the facets are the slopes that look toward it.
const FAR = ridge(
  '0 102L22 90L40 98L66 72L84 86L98 80L124 106L146 118L166 136L188 150L208 164',
  '320 106L302 116L290 112L274 132L258 144L238 164',
  'M22 90L40 98L33 112L27 102ZM66 72L84 86L78 102L71 88ZM98 80L124 106L146 118L122 120L106 102ZM290 112L274 132L258 144L276 142L286 126Z',
);
const NEAR = ridge(
  '0 124L26 112L52 128L78 120L104 140L130 146L162 164',
  '320 134L306 140L292 152L266 164',
  'M26 112L52 128L38 134ZM78 120L104 140L130 146L104 152L88 136ZM306 140L292 152L266 164H290L302 150Z',
);
const CLOUDS =
  'M132 126C162 119 190 124 220 121C250 118 280 125 312 124C284 130 250 128 226 130C194 132 162 131 132 126ZM168 146C192 141 214 145 238 142C258 141 272 145 284 146C262 150 236 148 216 150C198 151 182 149 168 146ZM196 102C216 98 238 101 262 100C246 105 224 105 196 102Z';
// The path of light on the lake: [top, width, x offset, opacity].
const GLINTS = [
  [166, 34, 0, 0.95],
  [170, 50, 3, 0.8],
  [175, 40, -5, 0.65],
  [181, 60, 2, 0.45],
  [188, 46, -3, 0.25],
] as const;

const mix = (c: string, pct: number, base: string): string => `color-mix(in srgb, ${c} ${pct}%, ${base})`;
const clamp = (n: number): number => Math.min(1, Math.max(0, n));
const o2 = (n: number): number => Number(n.toFixed(2));

// A sunset that lasts the session: the sun goes down behind the ridges and takes the light of the whole scene with it.
export default function Horizon({ m }: IDrawProps) {
  const id = `af-hz${useId().replace(/[^a-zA-Z0-9_-]/gu, '')}`;
  const { theme, night } = m;
  const a = ART[theme];
  const q = m.indef ? 1 : m.ringFrac;
  const cy = SUN_TOP + TRAVEL * (1 - q);
  const hi = m.heat(q);
  // The glow is strongest with the sun a little above the ridges and lingers after it has gone.
  const glow = q > 0.3 ? 0.35 + 0.65 * (1 - (q - 0.3) / 0.7) : 0.5 + 0.5 * (q / 0.3);
  const seen = clamp((SHORE + SUN_R - cy) / (2 * SUN_R));
  const at = Math.min(cy, SHORE).toFixed(1);
  // Out of its lamp colours the scene drains toward grey, so a session that is not running never looks sunny.
  const drained = m.multi ? undefined : 'saturate(.3)';
  const halo = night ? 0x8c : 0x73;
  return (
    <div
      className={PLATE}
      style={{
        position: 'absolute',
        left: 20,
        top: 8,
        width: W,
        height: H,
        overflow: 'hidden',
        borderRadius: 34,
        isolation: 'isolate',
        background: a.lake,
        boxShadow: CARD_SHADOW[theme],
      }}
    >
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: SHORE, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, background: a.dusk, filter: drained }} />
        <div
          style={{ position: 'absolute', inset: 0, background: a.high, filter: drained, opacity: o2(clamp(q * 1.25)) }}
        />
        {night && (
          <div style={{ position: 'absolute', inset: 0, opacity: o2(0.15 + 0.85 * (1 - q)) }}>
            <Stars pts={STARS} colors={['#FFFFFF', '#CFE4FF']} step={0.5} />
          </div>
        )}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: o2(glow),
            background: `radial-gradient(210px 96px at ${SUN_X}px ${SHORE}px, ${alpha(hi, night ? 0x99 : 0x80)}, transparent), linear-gradient(0deg, ${alpha(hi, night ? 0x4d : 0x40)}, transparent 62%)`,
          }}
        />
        <div
          className="af-tr"
          style={{
            position: 'absolute',
            left: SUN_X - SUN_R,
            top: -SUN_R,
            width: 2 * SUN_R,
            height: 2 * SUN_R,
            transform: `translateY(${f1(cy)}px)`,
          }}
        >
          {!m.hollow && (
            <div
              className="afx-breath"
              style={{
                position: 'absolute',
                inset: -78,
                borderRadius: '50%',
                background: `radial-gradient(closest-side, ${alpha(hi, halo)} 28%, ${alpha(hi, 0x33)} 56%, transparent)`,
              }}
            />
          )}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '50%',
              ...(m.hollow
                ? { border: `4px solid ${m.accent}`, background: alpha(m.accent, 0x1f) }
                : {
                    background: night
                      ? `radial-gradient(circle, #FFFFFF 0%, ${mix(hi, 30, '#FFFFFF')} 42%, ${mix(hi, 88, '#FFFFFF')} 92%)`
                      : `radial-gradient(circle, #FFFFFF 0%, ${mix(hi, 34, '#FFFFFF')} 44%, ${mix(hi, 78, '#FFFFFF')} 94%)`,
                    boxShadow: `0 0 26px 3px ${alpha(hi, night ? 0x8c : 0x59)}`,
                  }),
            }}
          />
        </div>
      </div>
      <svg
        style={{ position: 'absolute', left: 0, top: 0 }}
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={SUN_X} cy={at} r="180">
            <stop offset="0" style={{ stopColor: mix(hi, 60, '#FFFFFF') }} />
            <stop offset=".45" style={{ stopColor: hi, stopOpacity: 0.55 }} />
            <stop offset="1" style={{ stopColor: hi, stopOpacity: 0 }} />
          </radialGradient>
          <linearGradient id={`${id}m`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFFFFF" stopOpacity=".6" />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <mask id={`${id}k`} maskUnits="userSpaceOnUse" x="0" y={SHORE} width={W} height="46">
            <rect x="0" y={SHORE} width={W} height="46" fill={`url(#${id}m)`} />
          </mask>
        </defs>
        <g className={D}>
          <path d={CLOUDS} style={{ fill: a.cloud }} />
          <path d={CLOUDS} fill={`url(#${id})`} opacity={o2(0.55 * glow)} />
        </g>
        {[FAR, NEAR].map((r, i) => (
          <g key={r.line}>
            <path d={r.body} style={{ fill: mix(hi, i ? 3 : 9, i ? a.near : a.far) }} />
            <path d={r.facets} className={D} fill={`url(#${id})`} opacity={o2((night ? 0.42 : 0.6) * glow)} />
            <path
              d={r.line}
              fill="none"
              strokeWidth="1.2"
              strokeLinejoin="round"
              stroke={`url(#${id})`}
              opacity={o2(0.25 + 0.75 * glow)}
            />
          </g>
        ))}
        <g className={D} mask={`url(#${id}k)`}>
          <g transform={`matrix(1 0 0 -.5 0 ${SHORE * 1.5})`}>
            <path d={FAR.body} style={{ fill: a.far }} />
            <path d={NEAR.body} style={{ fill: a.near }} />
          </g>
        </g>
      </svg>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: SHORE,
          width: W,
          height: 92,
          opacity: o2(0.35 + 0.65 * seen),
          background: `radial-gradient(84px 100% at ${SUN_X}px 0, ${alpha(hi, night ? 0x73 : 0x59)}, transparent), linear-gradient(180deg, ${alpha(hi, night ? 0x33 : 0x26)}, transparent 70%)`,
        }}
      />
      <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: SHORE, opacity: o2(0.15 + 0.85 * seen) }}>
        {GLINTS.map(([top, w, dx, op], i) => (
          <div key={top} style={{ position: 'absolute', left: SUN_X + dx - w / 2, top, opacity: op }}>
            <div
              className={`afx-shim ${D}`}
              data-delay={(i * 0.5).toFixed(1)}
              style={{
                width: w,
                height: 2,
                borderRadius: 2,
                background: `linear-gradient(90deg, transparent, ${night ? mix(hi, 55, '#FFFFFF') : hi} 30% 70%, transparent)`,
              }}
            />
          </div>
        ))}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: SHORE - 0.5,
          width: W,
          height: 1,
          background: `linear-gradient(90deg, transparent, ${alpha(hi, 0xcc)} ${((SUN_X / W) * 100).toFixed(1)}%, transparent)`,
        }}
      />
      <Status m={m} style={{ position: 'absolute', left: 24, top: 20, justifyContent: 'flex-start' }} />
      <div
        style={{
          position: 'absolute',
          left: 23,
          bottom: 16,
          width: 276,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: 4,
        }}
      >
        <Reading
          m={m}
          play={crossFade}
          style={{
            fontFamily: DISPLAY,
            fontStretch: '125%',
            fontSize: fitSize(m.digits, 72, 272, 0.74),
            fontWeight: 600,
            letterSpacing: '-0.035em',
          }}
        />
        <EndLine m={m} px={14} />
      </div>
    </div>
  );
}
