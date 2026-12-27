import { useId } from 'react';
import type { TThemed } from '../art';
import { crossFade, fitSize, Reading, Status } from '../change';
import { alpha, f1 } from '../geometry';
import { card, D, EndLine, type IDrawProps, L, lmin, MONO, PLATE } from '../kit';

// The sea stands HIGH from the card's top at high tide and falls to LOW, the bed, at the end.
const W = 332;
const H = 282;
const HIGH = 58;
const LOW = 252;
const RANGE = LOW - HIGH;
// Fourteen 44 px half-waves: the loop moves 176 px, so 616 px keeps the 332 px card covered at every step.
const WAVE_W = 616;
const crest = (y: number, dy: number): string =>
  `M0 ${y}Q22 ${y + dy} 44 ${y}${Array.from({ length: 13 }, (_, i) => `T${(i + 2) * 44} ${y}`).join('')}`;
const MEAN = 10;
const SEA_H = MEAN + H;
const FRONT = crest(MEAN, -8);
const BACK = crest(MEAN, 7);
const QUARTERS = [1, 0.75, 0.5, 0.25, 0];
const mark = (total: number, q: number): string =>
  total >= 7200
    ? q === 0
      ? '0'
      : `${Number(((total / 3600) * q).toFixed(1))}h`
    : String(Math.round((total / 60) * q));

// The tide staff: blocks of a twentieth, a wider one at each quarter.
const POST_X = 262;
const POST_W = 11;
const BLOCKS = Array.from({ length: 10 }, (_, i) => f1(HIGH + (RANGE / 10) * i));
const BED = `M0 250C34 240 64 246 96 251C140 258 176 246 214 249C252 252 290 240 ${W} 246V${H}H0Z`;
const ROCKS =
  'M-4 262C2 232 16 218 34 220C48 222 52 232 66 234C82 236 90 250 98 264ZM196 262C204 246 214 240 226 242C236 232 254 230 264 240C278 238 288 250 294 264Z';
const ROCK_TOPS =
  'M2 238C10 224 22 219 34 220C46 222 50 230 62 233C48 235 40 229 30 229C18 228 10 232 2 238ZM206 249C212 242 220 240 227 242C238 232 253 231 263 239C250 238 242 240 232 247C222 247 214 246 206 249Z';
const SHAFTS = ['M30 0H64L20 200H-40Z', 'M118 0H138L112 200H70Z', 'M196 0H240L236 200H172Z'];
const BUBBLES = [
  { left: 52, bottom: 24, d: 6, delay: 0 },
  { left: 186, bottom: 18, d: 7, delay: 1.6 },
  { left: 122, bottom: 30, d: 5, delay: 3 },
  { left: 236, bottom: 40, d: 4, delay: 2.2 },
];

interface IArt {
  air: string;
  base: string;
  bed: string;
  rock: string;
  rockTop: string;
  post: readonly [string, string];
  // How much of the state colour the far water, the body and the depths hold, in percent.
  tint: readonly [number, number, number];
  veil: readonly [number, number];
}
const ART: TThemed<IArt> = {
  light: {
    air: 'radial-gradient(90% 70% at 74% 0%, #FFFFFF, transparent 70%), linear-gradient(180deg, #E3EBF6 0%, #F2F4F8 60%, #F1ECE4 100%)',
    base: '#F4FAFF',
    bed: '#DCD5C8',
    rock: '#C6CAD4',
    rockTop: '#DADDE4',
    post: ['#FFFFFF', '#3C4257'],
    tint: [16, 26, 44],
    veil: [0x47, 0x1f],
  },
  dark: {
    air: 'radial-gradient(90% 70% at 74% 0%, #1D2942, transparent 72%), linear-gradient(180deg, #0B101D 0%, #0D1322 60%, #10141F 100%)',
    base: '#081120',
    bed: '#1B1F2C',
    rock: '#232A3B',
    rockTop: '#343D53',
    post: ['#D5DBE8', '#1C2333'],
    tint: [44, 34, 14],
    veil: [0x52, 0x1a],
  },
  oled: {
    air: '#000000',
    base: '#000000',
    bed: '#0B0D13',
    rock: '#11151F',
    rockTop: '#1D2433',
    post: ['#B7BFD0', '#0F131D'],
    tint: [38, 28, 8],
    veil: [0x52, 0x1a],
  },
};

const mix = (c: string, pct: number, base: string): string => `color-mix(in srgb, ${c} ${pct}%, ${base})`;

// The time stands in the sea. The water falls past it as the session runs and leaves the wet wall and the bed behind.
export default function Tide({ m }: IDrawProps) {
  const id = `af-td${useId().replace(/[^a-zA-Z0-9_-]/gu, '')}`;
  const { accent, theme, night, t } = m;
  const a = ART[theme];
  const q = m.indef ? 1 : m.ringFrac;
  const level = HIGH + RANGE * (1 - q);
  const [far, body, deep] = a.tint;
  const foam = mix(accent, night ? 45 : 12, '#FFFFFF');
  const sea = { transform: `translateY(${f1(level - MEAN)}px)` };
  // With the tide out only a skin of water is left on the bed.
  const wet = q > 0.002;
  return (
    <div className={PLATE} style={card(m, { background: a.air })}>
      <div
        className={D}
        style={{
          position: 'absolute',
          left: 0,
          top: HIGH,
          width: W,
          height: `${f1(level - HIGH)}px`,
          borderTop: `1px dashed ${alpha(accent, 0x80)}`,
          background: `linear-gradient(180deg, ${alpha(accent, 0x05)}, ${alpha(accent, night ? 0x1f : 0x24)})`,
        }}
      />
      {wet && (
        <div className="af-tr" style={{ position: 'absolute', left: 0, top: 0, width: W, height: SEA_H, ...sea }}>
          <svg
            className="afx-wave2"
            style={{ position: 'absolute', left: 0, top: -7 }}
            width={WAVE_W}
            height={SEA_H}
            viewBox={`0 0 ${WAVE_W} ${SEA_H}`}
            aria-hidden="true"
          >
            <path d={`${BACK}V${SEA_H}H0Z`} style={{ fill: mix(accent, far, a.base) }} />
            <path d={BACK} fill="none" strokeWidth="1" opacity=".5" style={{ stroke: foam }} />
          </svg>
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: MEAN + 5,
              width: W,
              height: H,
              background: `linear-gradient(180deg, ${mix(accent, far, a.base)} 0, ${mix(accent, body, a.base)} 34px, ${mix(accent, deep, a.base)} 210px)`,
            }}
          />
          <svg
            className={D}
            style={{ position: 'absolute', left: 0, top: MEAN + 5 }}
            width={W}
            height="200"
            viewBox={`0 0 ${W} 200`}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`${id}s`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="190">
                <stop offset="0" style={{ stopColor: foam, stopOpacity: night ? 0.26 : 0.75 }} />
                <stop offset="1" style={{ stopColor: foam, stopOpacity: 0 }} />
              </linearGradient>
            </defs>
            {SHAFTS.map((d, i) => (
              <path key={d} className="afx-breath" data-delay={i} d={d} fill={`url(#${id}s)`} />
            ))}
          </svg>
        </div>
      )}
      <svg
        style={{ position: 'absolute', left: 0, top: 0 }}
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        aria-hidden="true"
      >
        <g className={D}>
          <path d={ROCKS} style={{ fill: a.rock }} />
          <path d={ROCK_TOPS} style={{ fill: a.rockTop }} />
        </g>
        <rect x={POST_X} y={HIGH - 16} width={POST_W} height={LOW - HIGH + 22} rx="2" style={{ fill: a.post[0] }} />
        <g className={D} style={{ fill: a.post[1] }}>
          {BLOCKS.map((y, i) => (
            <rect key={y} x={POST_X + (i % 2 ? POST_W / 2 : 0)} y={y} width={POST_W / 2} height={f1(RANGE / 20)} />
          ))}
        </g>
        <path d={BED} style={{ fill: a.bed }} />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: 26,
          top: 96,
          width: 230,
          height: 88,
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <Reading
          m={m}
          play={crossFade}
          style={{ fontSize: fitSize(m.digits, 82, 226), fontWeight: 700, letterSpacing: '-0.045em' }}
        />
      </div>
      {wet && (
        <div className="af-tr" style={{ position: 'absolute', left: 0, top: 0, width: W, height: SEA_H, ...sea }}>
          <svg
            className="afx-wave"
            style={{ position: 'absolute', left: 0, top: 0 }}
            width={WAVE_W}
            height={SEA_H}
            viewBox={`0 0 ${WAVE_W} ${SEA_H}`}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`${id}f`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="150">
                <stop offset="0" style={{ stopColor: alpha(accent, a.veil[0]) }} />
                <stop offset="1" style={{ stopColor: alpha(accent, a.veil[1]) }} />
              </linearGradient>
            </defs>
            <path d={`${FRONT}V${SEA_H}H0Z`} fill={`url(#${id}f)`} />
            <path d={FRONT} fill="none" strokeWidth="2" style={{ stroke: night ? foam : accent }} />
          </svg>
        </div>
      )}
      {wet && m.live && (
        <div
          className={D}
          style={{
            position: 'absolute',
            left: 0,
            top: `${f1(level + 6)}px`,
            width: W,
            bottom: 0,
            overflow: 'hidden',
          }}
        >
          {BUBBLES.map((b) => (
            <span
              key={b.left}
              className="afx-rise"
              data-delay={b.delay}
              style={{
                position: 'absolute',
                left: b.left,
                bottom: b.bottom,
                width: b.d,
                height: b.d,
                borderRadius: '50%',
                border: `1px solid ${foam}`,
              }}
            />
          ))}
        </div>
      )}
      <Status m={m} style={{ position: 'absolute', left: 28, top: 22, justifyContent: 'flex-start' }} />
      <div style={{ position: 'absolute', left: 28, top: 188, width: 224 }}>
        <EndLine m={m} px={15} style={{ color: t.ink, fontWeight: 500 }} />
      </div>
      {!m.indef &&
        m.total > 0 &&
        QUARTERS.map((s) => (
          <span
            key={s}
            className={L}
            style={{
              position: 'absolute',
              left: POST_X + POST_W + 6,
              top: Math.round(HIGH + RANGE * (1 - s) - 8),
              lineHeight: '16px',
              whiteSpace: 'nowrap',
              fontFamily: MONO,
              fontSize: lmin(12),
              fontWeight: 500,
              color: t.ink,
            }}
          >
            {mark(m.total, s)}
          </span>
        ))}
    </div>
  );
}
