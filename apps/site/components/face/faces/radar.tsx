import { BLACK, NAVY, type TThemed, WHITE } from '../art';
import { crossFade, Reading, Status } from '../change';
import { alpha, f1, P, ticks } from '../geometry';
import { card, D, EndLine, type IDrawProps, L, lmin, MONO, PLATE } from '../kit';
import type { TFaceTheme } from '../model';

// The scope is larger than its window and sits off to the right, so the reading has the lower left to itself.
const OX = 208;
const OY = 116;
const REACH = 170;
const BEAM = 250;
const RINGS = [1, 2, 3, 4] as const;
const SPOKES = ticks(12, 260, 12, () => true, OX, OY);
const EDGE = ticks(REACH + 3, REACH + 8, 120, (i) => i % 5 !== 0, OX, OY);
const EDGE_TENS = ticks(REACH + 3, REACH + 13, 24, () => true, OX, OY);
// A stretch of coast, for something to look out over.
const COAST =
  'M340 138C322 140 316 152 304 156C290 161 292 176 280 184C266 193 270 208 256 216C242 224 248 244 236 290H340Z';
const SHOAL =
  'M340 126C318 128 306 142 294 146C278 152 280 168 268 175C252 184 257 200 243 208C228 217 234 240 222 290';

interface IScope {
  drop: string;
  glass: string;
  rim: string;
}
const KIT: TThemed<IScope> = {
  light: {
    drop: `0 1px 2px ${WHITE(0.9)}`,
    glass: `radial-gradient(90% 70% at 24% 0%, ${WHITE(0.75)}, transparent 60%)`,
    rim: `inset 0 3px 12px ${NAVY(0.18)}, inset 0 0 0 1px ${NAVY(0.1)}`,
  },
  dark: {
    drop: `0 1px 3px ${BLACK(0.8)}`,
    glass: `radial-gradient(90% 70% at 24% 0%, ${WHITE(0.08)}, transparent 60%)`,
    rim: `inset 0 4px 18px ${BLACK(0.75)}, inset 0 0 0 1px ${BLACK(0.7)}, inset 0 1.5px 0 ${WHITE(0.08)}`,
  },
  oled: { drop: 'none', glass: 'none', rim: 'none' },
};

// The screen is tinted by its own phosphor, which takes the state colour; by day it is a pale chart.
const water = (theme: TFaceTheme, acc: string): string =>
  theme === 'light'
    ? `radial-gradient(circle at ${OX}px ${OY}px, color-mix(in srgb, ${acc} 5%, #FCFDFE) 0%, color-mix(in srgb, ${acc} 13%, #E9EEF3) 100%)`
    : theme === 'oled'
      ? '#000000'
      : `radial-gradient(circle at ${OX}px ${OY}px, color-mix(in srgb, ${acc} 17%, #050B0C) 0%, color-mix(in srgb, ${acc} 7%, #04080A) 55%, #020405 100%)`;
const shore = (theme: TFaceTheme, acc: string): string =>
  theme === 'light' ? `color-mix(in srgb, ${acc} 8%, #E7EBF1)` : theme === 'oled' ? '#000000' : '#030607';

// The contact's course: it starts far out on the left and curves in to the centre as the time runs out.
const contact = (left: number): readonly [number, number] => P(REACH * left, 345 - 60 * left, OX, OY);
const course = (from: number, to: number): string => {
  const n = Math.max(2, Math.ceil((to - from) * 24));
  return Array.from({ length: n + 1 }, (_, i) => {
    const [x, y] = contact(from + ((to - from) * i) / n);
    return `${i ? 'L' : 'M'}${f1(x)} ${f1(y)}`;
  }).join('');
};

// A wide scope: the end of the session is a contact on its way in, so its distance from the centre is the time left.
export default function Radar({ m }: IDrawProps) {
  const { t, accent: acc, theme } = m;
  const kit = KIT[theme];
  // A session with no end has nothing on its way in, so the contact holds its distance.
  const left = m.indef ? 0.7 : m.ringFrac;
  const [bx, by] = contact(left);
  const bearing = 345 - 60 * left;
  const wake = [1, 2, 3, 4, 5].map((i) => left + i * 0.045).filter((q) => q <= 1);
  const bright = m.awake || m.st === 'idle' || m.st === 'starting';
  const chars = m.digits.length;
  const under = shore(theme, acc);
  return (
    <div className={PLATE} style={card(m, { background: water(theme, acc) })}>
      <div
        className="afx-spin"
        style={{
          position: 'absolute',
          left: OX - BEAM,
          top: OY - BEAM,
          width: BEAM * 2,
          height: BEAM * 2,
          borderRadius: '50%',
          // The beam leads clockwise and its afterglow decays over the third of a turn behind it.
          background: `conic-gradient(from 240deg, transparent 0deg, ${alpha(acc, 0x08)} 40deg, ${alpha(acc, 0x18)} 85deg, ${alpha(acc, 0x36)} 109deg, ${alpha(acc, m.night ? 0x80 : 0x66)} 119.6deg, transparent 120deg 360deg)`,
          opacity: bright ? 1 : 0.3,
          // At rest the beam has just passed the contact, so it reads as freshly painted.
          transform: `rotate(${f1(bearing + 12)}deg)`,
        }}
      >
        <span
          style={{
            position: 'absolute',
            left: BEAM - 1,
            top: 0,
            width: 2,
            height: BEAM,
            background: `linear-gradient(to top, ${alpha(acc, 0x33)}, ${acc} 60%)`,
          }}
        />
      </div>
      <svg
        style={{ position: 'absolute', left: 0, top: 0 }}
        width={332}
        height={282}
        viewBox="0 0 332 282"
        aria-hidden="true"
      >
        <path className={D} d={SPOKES} strokeWidth="1" style={{ stroke: alpha(acc, 0x1c) }} />
        <g className={D}>
          <path d={SHOAL} fill="none" strokeWidth="1" strokeDasharray="2 5" style={{ stroke: alpha(acc, 0x66) }} />
          <path d={COAST} strokeWidth="1.4" style={{ fill: alpha(acc, 0x1f), stroke: alpha(acc, 0x80) }} />
        </g>
        {RINGS.map((i) => (
          <circle
            key={i}
            cx={OX}
            cy={OY}
            r={(REACH * i) / 4}
            fill="none"
            strokeWidth={i === 4 ? 1.8 : 1.1}
            style={{ stroke: alpha(acc, i === 4 ? 0x99 : 0x4d) }}
          />
        ))}
        <path className={D} d={EDGE} strokeWidth="1" style={{ stroke: alpha(acc, 0x66) }} />
        <path className={D} d={EDGE_TENS} strokeWidth="1.6" style={{ stroke: alpha(acc, 0xb3) }} />
        {!m.indef && left > 0.02 && (
          <path
            d={course(0, left)}
            fill="none"
            strokeWidth="1.6"
            strokeDasharray="2 5"
            strokeLinecap="round"
            style={{ stroke: acc }}
          />
        )}
        {!m.indef &&
          wake.map((q, i) => {
            const [x, y] = contact(q);
            return (
              <circle
                key={i}
                cx={f1(x)}
                cy={f1(y)}
                r={f1(4 - i * 0.5)}
                opacity={f1(0.6 - i * 0.1)}
                style={{ fill: acc }}
              />
            );
          })}
        <circle cx={OX} cy={OY} r="9" fill="none" strokeWidth="1.6" style={{ stroke: acc }} />
        <circle cx={OX} cy={OY} r="3.4" style={{ fill: acc }} />
        <circle className="afx-pulse" cx={f1(bx)} cy={f1(by)} r="17" opacity={m.haloOp} style={{ fill: acc }} />
        <circle cx={f1(bx)} cy={f1(by)} r="7" strokeWidth="2.6" style={{ fill: m.hollow ? under : acc, stroke: acc }} />
        <path
          className={D}
          d="M-14 -8V-14H-8M8 -14H14V-8M14 8V14H8M-8 14H-14V8"
          transform={`translate(${f1(bx)} ${f1(by)})`}
          fill="none"
          strokeWidth="1.8"
          strokeLinecap="round"
          style={{ stroke: t.ink }}
        />
      </svg>
      {!m.indef &&
        RINGS.slice(0, 3).map((i) => {
          const [x, y] = P((REACH * i) / 4, 52, OX, OY);
          return (
            <span
              key={i}
              className={L}
              style={{
                position: 'absolute',
                left: `${f1(x)}px`,
                top: `${f1(y)}px`,
                padding: '0 3px',
                borderRadius: 3,
                transform: 'translate(-50%, -50%)',
                background: under,
                fontFamily: MONO,
                fontSize: lmin(10),
                fontWeight: 500,
                lineHeight: 1.2,
                color: t.ink2,
              }}
            >
              {Math.round((m.total * i) / 240)}
            </span>
          );
        })}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(78% 62% at 14% 100%, ${under} 48%, transparent 100%)`,
        }}
      />
      <div style={{ position: 'absolute', left: 24, bottom: 20, width: 236, textShadow: kit.drop }}>
        <Status m={m} style={{ justifyContent: 'flex-start' }} />
        <Reading
          m={m}
          play={crossFade}
          style={{
            justifyContent: 'flex-start',
            margin: '5px 0 6px -3px',
            fontFamily: MONO,
            fontSize: Math.min(62, Math.floor(206 / (chars * 0.58))),
            fontWeight: 500,
            letterSpacing: '-0.05em',
          }}
        />
        <EndLine m={m} px={14} style={{ display: 'block', color: t.ink, lineHeight: 1.15 }} />
      </div>
      <div
        className={D}
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 'inherit',
          background: kit.glass,
          boxShadow: kit.rim,
        }}
      />
    </div>
  );
}
