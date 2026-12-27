import type { CSSProperties } from 'react';
import { BLACK, NAVY, WHITE } from '../art';
import { crossFade, moves, parts, pushUp, Status, Swap } from '../change';
import { f1, ticks } from '../geometry';
import { card, D, DISPLAY, EndLine, type IDrawProps, PLATE, sweep } from '../kit';
import type { TFaceTheme } from '../model';

interface IArt {
  ground: string;
  disc: string;
  ink: string;
  light: string;
  // The minutes' block, its corner shape and the seconds' block, each with the colour printed on it.
  a: string;
  aInk: string;
  aShape: string;
  b: string;
  bInk: string;
  half: string;
  halfGround: string;
  rule: string;
}

// Three flat inks on paper by day and on deep ink at night; OLED keeps the ground black and colours the figures.
const ART: Readonly<Record<TFaceTheme, IArt>> = {
  light: {
    ground: '#F3EEE3',
    disc: '#1A1C24',
    ink: '#1A1C24',
    light: `radial-gradient(110% 90% at 0% 0%, ${WHITE(0.55)}, transparent 60%), linear-gradient(135deg, transparent 55%, ${NAVY(0.04)})`,
    a: '#EFBE33',
    aInk: '#14161F',
    aShape: '#DDA41C',
    b: '#6633F5',
    bInk: '#FFFFFF',
    half: '#EFBE33',
    halfGround: '#4F22CF',
    rule: 'transparent',
  },
  dark: {
    ground: '#14161F',
    disc: '#2A2F42',
    ink: '#F1F1F5',
    light: `radial-gradient(110% 90% at 0% 0%, ${WHITE(0.045)}, transparent 60%), linear-gradient(135deg, transparent 55%, ${BLACK(0.25)})`,
    a: '#EDB932',
    aInk: '#14161F',
    aShape: '#D69C18',
    b: '#5B2CE0',
    bInk: '#FFFFFF',
    half: '#EDB932',
    halfGround: '#441BB5',
    rule: 'transparent',
  },
  oled: {
    ground: '#000000',
    disc: '#1C2030',
    ink: '#F1F1F5',
    light: 'none',
    a: '#000000',
    aInk: '#F2BE3A',
    aShape: '#F2BE3A',
    b: '#000000',
    bInk: '#9F7BFF',
    half: '#9F7BFF',
    halfGround: '#1C2030',
    rule: '#262B3B',
  },
};

// The pie is drawn with r 88 around 112, 132 and set on the left half of the 332 × 282 card at 0.84 of that size.
const DX = 112;
const DY = 132;
const PIE = 'translate(3.9 -8.9) scale(.84)';
const HOURS = ticks(72, 82, 12, () => true, DX, DY);
const MINUTES = ticks(78, 82, 60, (i) => i % 5 !== 0, DX, DY);

// The pie of time left on the disc, starting at 12.
export const bauhausPie = (deg: number): string => {
  if (deg <= 0.05) return '';
  if (deg >= 359.9) return 'M112 44 A88 88 0 1 1 111.9 44 Z';
  const q = ((deg - 90) * Math.PI) / 180;
  return `M112 132 L112 44 A88 88 0 ${deg > 180 ? 1 : 0} 1 ${f1(112 + 88 * Math.cos(q))} ${f1(132 + 88 * Math.sin(q))} Z`;
};

// The two colour blocks on the right, split where the poster grid splits.
const X = 188;
const Y = 170;
const PAD = 12;
const CAP = 0.69;
const HALF_D = 52;

// One line of figures whose window is its cap height with a little air for round shapes.
const line = (fs: number, stretch: string): CSSProperties => ({
  position: 'absolute',
  left: PAD,
  height: Math.round(fs * CAP) + 8,
  overflow: 'hidden',
  fontFamily: DISPLAY,
  fontStretch: stretch,
  fontSize: fs,
  fontWeight: 800,
  letterSpacing: '-0.03em',
  lineHeight: `${Math.round(fs * CAP) + 8}px`,
  fontVariantNumeric: 'tabular-nums',
  whiteSpace: 'nowrap',
});

// A poster in primary shapes, each with a job: the circle is the session, the square holds the minutes and a
// half-disc turns once a minute beside the seconds.
export default function Bauhaus({ m }: IDrawProps) {
  const a = ART[m.theme];
  const on = moves(m);
  const { a: min, b: sec } = parts(m);
  // Hours take the narrow cut, so the reading keeps its height: 0.4 em a figure and 0.19 em for the colon.
  const hours = min.includes(':');
  const n = min.replace(/\D/gu, '').length;
  const fs = !sec ? 104 : hours ? Math.min(88, Math.floor(124 / (n * 0.4 + 0.19))) : 114;
  const cap = Math.round(fs * CAP);
  return (
    <div className={PLATE} style={card(m, { background: `${a.light === 'none' ? '' : `${a.light}, `}${a.ground}` })}>
      <svg
        style={{ position: 'absolute', left: 0, top: 0 }}
        width="332"
        height="282"
        viewBox="0 0 332 282"
        aria-hidden="true"
      >
        <g transform={PIE}>
          <circle cx={DX} cy={DY} r="88" fill={a.disc} />
          <path d={bauhausPie(360 * m.ringFrac)} style={{ fill: m.accent }} />
          <path className={D} d={MINUTES} fill="none" stroke={a.ground} strokeOpacity=".32" strokeWidth="1" />
          <path d={HOURS} fill="none" stroke={a.ground} strokeOpacity=".6" strokeWidth="2.6" />
          <circle cx={DX} cy={DY} r="10" fill={a.ground} />
          <circle cx={DX} cy={DY} r="3.5" fill={a.disc} />
        </g>
        <path d="M86 7 H110 L98 25 Z" fill={a.ink} />
        <rect x="24" y="190" width="148" height="7" fill={a.ink} />
        <rect x={X} y="0" width={332 - X} height={Y} fill={a.a} />
        <path d="M332 0 H270 A62 62 0 0 0 332 62 Z" fill={a.aShape} />
        <rect x={X} y={Y} width={332 - X} height={282 - Y} fill={a.b} />
        <path d={`M${X} 0 V282 M${X} ${Y} H332`} fill="none" stroke={a.rule} strokeWidth="2" />
      </svg>
      <div style={{ position: 'absolute', left: X, top: 0, width: 332 - X, height: Y, color: a.aInk }}>
        <div style={{ ...line(fs, hours ? '62%' : '87.5%'), top: Y - 16 - cap - 4 }}>
          <Swap v={min} on={on} play={pushUp} />
        </div>
      </div>
      <div style={{ position: 'absolute', left: X, top: Y, width: 332 - X, height: 282 - Y, color: a.bInk }}>
        {sec && (
          <div style={{ ...line(58, '87.5%'), top: 32 }}>
            <Swap v={sec} on={on} play={crossFade} />
          </div>
        )}
        <div
          style={{
            position: 'absolute',
            left: 80,
            top: 30,
            width: HALF_D,
            height: HALF_D,
            borderRadius: '50%',
            background: a.halfGround,
          }}
        >
          <div
            className="afx-s"
            style={{
              ...sweep(m),
              width: HALF_D,
              height: HALF_D,
              borderRadius: '50%',
              background: `linear-gradient(90deg, transparent 50%, ${a.half} 50%)`,
            }}
          />
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 24,
          top: 206,
          width: 152,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: 4,
          lineHeight: 1.2,
        }}
      >
        <Status m={m} style={{ justifyContent: 'flex-start' }} />
        <EndLine m={m} px={14} style={{ color: a.ink, textWrap: 'balance' }} />
      </div>
    </div>
  );
}
