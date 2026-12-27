import type { ReactNode } from 'react';
import { BLACK, CARD_SHADOW, fxInk, NAVY, WHITE } from '../art';
import { EASE_OUT, fitSize, Reading, type TPlay } from '../change';
import { alpha, f1, P } from '../geometry';
import { card, D, DISPLAY, EndLine, type IDrawProps, Kicker, PLATE } from '../kit';
import type { TFaceTheme } from '../model';

interface IArt {
  glass: string;
  // The cover glass: a soft reflection from the top left and a deeper rim where the glass meets the bezel.
  sheen: string;
  rim: string;
  off: string;
  lampLine: string;
  lampInk: string;
  lampOn: string;
  video: string;
}

// A pale instrument by day, a dark cluster at night, true black in OLED.
const NIGHT: IArt = {
  glass: 'radial-gradient(80% 70% at 50% 60%, #0D1222, #03050A 75%)',
  sheen: `linear-gradient(152deg, ${WHITE(0.06)} 0%, ${WHITE(0)} 32%)`,
  rim: `inset 0 0 0 1px ${WHITE(0.03)}, inset 0 -26px 48px ${BLACK(0.45)}`,
  off: '#161D2E',
  lampLine: '#1F2738',
  lampInk: '#7380A0',
  lampOn: '#05070C',
  video: '#7CBBFF',
};
const ART: Readonly<Record<TFaceTheme, IArt>> = {
  light: {
    glass: 'radial-gradient(80% 70% at 50% 60%, #FFFFFF, #ECEFF5 75%)',
    sheen: `linear-gradient(152deg, ${WHITE(0.9)} 0%, ${WHITE(0)} 34%)`,
    rim: `inset 0 0 0 1px ${WHITE(0.7)}, inset 0 -22px 44px ${NAVY(0.06)}`,
    off: '#DCE0E9',
    lampLine: '#D3D6E0',
    lampInk: '#5C6275',
    lampOn: '#FFFFFF',
    video: '#1C64B8',
  },
  dark: NIGHT,
  oled: {
    ...NIGHT,
    glass: 'radial-gradient(80% 70% at 50% 60%, #060912, #000000 75%)',
    sheen: `linear-gradient(152deg, ${WHITE(0.04)} 0%, ${WHITE(0)} 30%)`,
    rim: `inset 0 0 0 1px ${WHITE(0.03)}`,
    off: '#0E1320',
  },
};

// The scale opens like a horn: thin where the time runs out, tall at a full tank.
const HS = 46;
const A0 = -104;
const SPAN = 208;
const X = 166;
const Y = 184;
const inner = (q: number): number => 124 - 10 * q;
const outer = (q: number): number => 131 + 21 * q;
const spot = (rr: number, q: number): string => {
  const [x, y] = P(rr, A0 + SPAN * q, X, Y);
  return `${f1(x)} ${f1(y)}`;
};
const SEGS = Array.from({ length: HS }, (_, i) => {
  const a = (i + 0.13) / HS;
  const b = (i + 0.87) / HS;
  return `M${spot(inner(a), a)}L${spot(outer(a), a)}L${spot(outer(b), b)}L${spot(inner(b), b)}Z`;
});
// A line that follows the outer edge of the scale from one share of it to another.
const rim = (q0: number, q1: number): string =>
  `M${Array.from({ length: 13 }, (_, i) => q0 + ((q1 - q0) * i) / 12)
    .map((q) => spot(outer(q) + 6, q))
    .join('L')}`;
const LOW = rim(0, 0.084);
const HALF = rim(0.095, 0.25);
const REST = rim(0.261, 1);

// The old figure stays a moment as an afterimage on the glass while the new one is already there.
const afterglow: TPlay = (now, old) => {
  now.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 260, easing: EASE_OUT });
  old.animate([{ opacity: 0.55 }, { opacity: 0 }], { duration: 640, easing: 'ease-out' });
};

// A tell-tale as cars draw them: a symbol, solid when lit and an outline when not.
function Lamp({
  a,
  on,
  color,
  glow,
  children,
}: {
  a: IArt;
  on: boolean;
  color: string;
  glow: boolean;
  children: ReactNode;
}) {
  return (
    <span
      className={D}
      style={{
        width: 46,
        height: 30,
        borderRadius: 15,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: on ? a.lampOn : a.lampInk,
        background: on ? color : 'transparent',
        boxShadow: on ? (glow ? `0 0 14px ${alpha(color, 0x59)}` : undefined) : `inset 0 0 0 1px ${a.lampLine}`,
      }}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {children}
      </svg>
    </span>
  );
}

// A driver's display thrown on the glass: a horn-shaped scale of time left over slanted figures and tell-tales.
export default function Hud({ m }: IDrawProps) {
  const a = ART[m.theme];
  const acc = m.accent;
  const q = m.indef ? 1 : m.ringFrac;
  const heat = m.indef ? m.mc1 : m.heat(q);
  const lit = m.st === 'up' ? 0 : Math.max(q > 0 ? 1 : 0, Math.round(q * HS));
  const lead = lit > 0 ? SEGS[lit - 1] : undefined;
  const glow = m.night && !m.thumb;
  return (
    <div className={PLATE} style={card(m, { background: a.glass, boxShadow: `${CARD_SHADOW[m.theme]}, ${a.rim}` })}>
      <div
        className={D}
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(64% 46% at 50% 108%, ${alpha(acc, m.night ? 0x2b : 0x1f)}, transparent)`,
        }}
      />
      <svg
        style={{ position: 'absolute', left: 0, top: 0 }}
        width="332"
        height="282"
        viewBox="0 0 332 282"
        aria-hidden="true"
      >
        <path d={SEGS.slice(lit).join(' ')} fill={a.off} />
        {SEGS.slice(0, Math.max(0, lit - 1)).map((d, i) => (
          // The light builds toward the reading, like the tail behind a needle.
          <path key={i} d={d} style={{ fill: heat, fillOpacity: Number((0.42 + (0.58 * (i + 1)) / lit).toFixed(2)) }} />
        ))}
        {lead && (
          <g className={m.live ? 'afx-breath' : undefined}>
            {glow && (
              <path d={lead} fill="none" strokeWidth="7" strokeLinejoin="round" style={{ stroke: alpha(heat, 0x4d) }} />
            )}
            <path d={lead} style={{ fill: m.night ? `color-mix(in srgb, ${heat} 45%, #FFFFFF)` : heat }} />
          </g>
        )}
        <g className={D} fill="none" strokeWidth="2" strokeLinecap="round">
          <path d={LOW} style={{ stroke: m.heat(0.05) }} />
          <path d={HALF} style={{ stroke: m.heat(0.2) }} />
          <path d={REST} style={{ stroke: a.lampLine }} />
        </g>
      </svg>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 82,
          width: 332,
          height: 138,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 3,
          color: fxInk(!m.night),
        }}
      >
        <Kicker m={m} color={acc} />
        <Reading
          m={m}
          play={afterglow}
          style={{
            fontFamily: DISPLAY,
            fontStretch: '100%',
            // Sized to clear the scale's inner edge with the slant included.
            fontSize: fitSize(m.digits, 84, 218, 0.6),
            fontWeight: 700,
            letterSpacing: '-0.02em',
            whiteSpace: 'nowrap',
            transform: 'skewX(-10deg)',
            // The readout is lit from within at night; printed ink by day.
            textShadow: m.night ? `0 0 20px ${alpha(acc, 0x4d)}` : undefined,
          }}
        />
        <EndLine m={m} px={14} style={{ whiteSpace: 'nowrap' }} />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 232,
          width: 332,
          display: 'flex',
          justifyContent: 'center',
          gap: 8,
        }}
      >
        <Lamp a={a} on={m.awake} color={acc} glow={glow}>
          <path d="M3 4.5H17V13.5H3ZM7.5 16.5H12.5" />
        </Lamp>
        <Lamp a={a} on={m.st === 'fallback'} color={a.video} glow={glow}>
          <path d="M6.5 4.5L15 10L6.5 15.5Z" />
        </Lamp>
        <Lamp a={a} on={m.st === 'paused' && !m.needs} color={acc} glow={glow}>
          <path d="M7.5 5V15M12.5 5V15" strokeWidth="2.6" />
        </Lamp>
        <Lamp a={a} on={m.st === 'blocked' || m.st === 'unsupported' || m.needs} color={acc} glow={glow}>
          <path d="M10 3.5L17.5 16.5H2.5ZM10 8.5V11.5M10 14V14.1" />
        </Lamp>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 332,
          height: 282,
          background: a.sheen,
          pointerEvents: 'none',
        }}
      />
    </div>
  );
}
