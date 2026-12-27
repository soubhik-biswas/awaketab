import { type CSSProperties, useId } from 'react';
import { BLACK, NAVY, type TThemed, WHITE } from '../art';
import { moves, pushUp, Swap } from '../change';
import { SERIF } from '../fonts';
import { alpha, arc, f1, P, ticks } from '../geometry';
import { D, DialLabel, EndLine, hand, type IDrawProps, Kicker, L, Svg } from '../kit';
import { band, Crystal, Lamp, minutesSpan, snug } from './analog-dial';

// The hours sit off-centre, low on the left, which leaves the upper right for the outsize windows.
const X = 126;
const Y = 186;
const R = 68;
const NUMERALS = [
  ['12', 0],
  ['3', 90],
  ['6', 180],
  ['9', 270],
] as const;
const INDICES = ticks(43, 52, 12, (i) => i % 3 !== 0, X, Y);
const RAIL = ticks(58, 62, 60, (i) => i % 5 !== 0, X, Y);
const FIVES = ticks(56, 62, 12, () => true, X, Y);
const RESERVE = { r: 124, from: 98, span: 80 } as const;
const RESERVE_TICKS = [0, 1, 2, 3, 4]
  .map((i) => {
    const deg = RESERVE.from + (RESERVE.span * i) / 4;
    return `M${P(RESERVE.r - 9, deg)
      .map(f1)
      .join(' ')}L${P(RESERVE.r - 4.5, deg)
      .map(f1)
      .join(' ')}`;
  })
  .join('');
const DAUPHINE = 'polygon(50% 0, 100% 82%, 50% 100%, 0 82%)';

// Rose gold: the lit edge, the body and the shaded edge.
const GOLD: TThemed<readonly [string, string, string]> = {
  light: ['#E9C691', '#A97B3E', '#6F4E22'],
  dark: ['#FFE9C8', '#DDB27A', '#85602F'],
  oled: ['#F6DDB6', '#C99E66', '#6B4C25'],
};
// Engine turning that fans out from the off-centre hours: midnight blue by night, silvered opaline by day.
const AT = '30.9% 61%';
const DIAL: TThemed<CSSProperties> = {
  light: {
    background: `repeating-conic-gradient(at ${AT}, ${NAVY(0.045)} 0 1deg, transparent 1deg 2deg), repeating-radial-gradient(circle at ${AT}, ${WHITE(0.5)} 0 2px, transparent 2px 5px), conic-gradient(from 20deg at ${AT}, ${WHITE(0.9)}, transparent 12%, ${NAVY(0.07)} 26%, transparent 44%, ${WHITE(0.8)} 60%, transparent 78%, ${WHITE(0.9)}), linear-gradient(145deg, #FFFFFF, #E4E6EE)`,
    boxShadow: `inset 0 2px 6px ${NAVY(0.16)}, inset 0 -1px 0 #FFFFFF`,
  },
  dark: {
    background: `repeating-conic-gradient(at ${AT}, ${WHITE(0.04)} 0 1deg, transparent 1deg 2deg), repeating-radial-gradient(circle at ${AT}, ${BLACK(0.16)} 0 2px, transparent 2px 5px), conic-gradient(from 20deg at ${AT}, ${WHITE(0.16)}, transparent 12%, ${BLACK(0.3)} 26%, transparent 44%, ${WHITE(0.09)} 60%, transparent 78%, ${WHITE(0.16)}), linear-gradient(145deg, #2A3C74, #131D40 52%, #080D20)`,
    boxShadow: `inset 0 2px 7px ${BLACK(0.6)}, inset 0 -1px 0 ${WHITE(0.07)}`,
  },
  oled: { background: '#000000', boxShadow: 'inset 0 0 0 1px #1A1712' },
};
const WELL: TThemed<CSSProperties> = {
  light: {
    background: `repeating-radial-gradient(circle, ${NAVY(0.03)} 0 1px, transparent 1px 3px), #FCFCFE`,
    boxShadow: `inset 1px 3px 6px ${NAVY(0.2)}`,
  },
  dark: {
    background: `repeating-radial-gradient(circle, ${WHITE(0.03)} 0 1px, transparent 1px 3px), #0A1026`,
    boxShadow: `inset 1px 3px 8px ${BLACK(0.75)}`,
  },
  oled: { background: '#000000' },
};
const WINDOW: TThemed<CSSProperties> = {
  light: { background: 'linear-gradient(180deg, #ECEEF4, #FFFFFF 30%)', boxShadow: `inset 0 2px 4px ${NAVY(0.22)}` },
  dark: { background: 'linear-gradient(180deg, #05070F, #10182F 40%)', boxShadow: `inset 0 3px 5px ${BLACK(0.8)}` },
  oled: { background: '#000000' },
};
const W = 118;
const GAP = 3;

// A dress watch with its hours off-centre and the time left in outsize gold-framed windows.
export default function Luxe({ m }: IDrawProps) {
  const { t, accent } = m;
  const id = `af-lx${useId().replace(/[^a-zA-Z0-9_-]/gu, '')}`;
  const [lit, gold, shade] = GOLD[m.theme];
  const span = minutesSpan(m);
  const [ex, ey] = P(60, m.minDeg + span, X, Y);
  const metal = `linear-gradient(90deg, ${lit} 50%, ${gold} 50%)`;
  // The shadow sits on the turning hand and the dauphine cut on its blade, so the cut cannot clip the shadow away.
  const lift = { filter: `drop-shadow(1px 3px 2px ${m.night ? BLACK(0.6) : NAVY(0.3)})` };
  const blade = <span style={{ position: 'absolute', inset: 0, background: metal, clipPath: DAUPHINE }} />;
  const at = (len: number, w: number): CSSProperties => ({ left: X - w / 2, top: Y - len });
  const values = m.digits.split(':');
  const n = values.length;
  const chars = values.join('').length;
  const px = Math.min(42, Math.floor((W - GAP * (n - 1) - 7 * n) / chars / 0.6));
  const { r, from, span: turn } = RESERVE;
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: 39,
          top: 14,
          width: 282,
          height: 282,
          borderRadius: '50%',
          ...DIAL[m.theme],
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: X - R,
          top: Y - R,
          width: R * 2,
          height: R * 2,
          borderRadius: '50%',
          ...WELL[m.theme],
        }}
      />
      <Svg>
        <defs>
          <radialGradient id={`${id}g`} gradientUnits="userSpaceOnUse" cx={X} cy={Y} r="63">
            <stop offset=".1" style={{ stopColor: accent, stopOpacity: 0.06 }} />
            <stop offset="1" style={{ stopColor: accent, stopOpacity: m.night ? 0.6 : 0.4 }} />
          </radialGradient>
          <linearGradient id={`${id}r`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: lit }} />
            <stop offset=".5" style={{ stopColor: gold }} />
            <stop offset="1" style={{ stopColor: shade }} />
          </linearGradient>
        </defs>
        <circle cx="180" cy="155" r="138" fill="none" strokeWidth="1.2" stroke={`url(#${id}r)`} />
        <path d={band(6, 63, m.minDeg, span, X, Y)} fill={`url(#${id}g)`} />
        <path d={arc(63.5, m.minDeg, m.minDeg + span, X, Y)} fill="none" strokeWidth="2" style={{ stroke: accent }} />
        <circle cx={X} cy={Y} r={R} fill="none" strokeWidth="2.4" stroke={`url(#${id}r)`} />
        <path className={D} d={RAIL} strokeWidth=".9" opacity=".65" style={{ stroke: t.ink2 }} />
        <path className={D} d={FIVES} strokeWidth="1.5" style={{ stroke: t.ink }} />
        <path d={INDICES} strokeWidth="2.6" style={{ stroke: gold }} />
        {span > 0 && <circle cx={f1(ex)} cy={f1(ey)} r="3.6" style={{ fill: accent }} />}
        <path
          d={arc(r, from, from + turn)}
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          style={{ stroke: alpha(gold, 0x40) }}
        />
        <path
          d={arc(r, from, from + turn * (m.indef ? 1 : m.ringFrac))}
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          style={{ stroke: accent }}
        />
        <path className={D} d={RESERVE_TICKS} strokeWidth="1.3" style={{ stroke: gold }} />
      </Svg>
      {NUMERALS.map(([num, deg]) => (
        <DialLabel
          key={num}
          m={m}
          text={num}
          rr={44}
          deg={deg}
          fs={19}
          cx={X}
          cy={Y}
          color={t.ink}
          extra={{ fontFamily: SERIF, fontWeight: 400, letterSpacing: '-0.02em', fontVariantNumeric: 'lining-nums' }}
        />
      ))}
      <div className="afx-h" style={hand(36, 7, 10, m.hourDeg, m.hourDeg0, 'none', { ...lift, ...at(36, 10) })}>
        {blade}
      </div>
      <div className="afx-m" style={hand(55, 8, 8, m.minDeg, m.minDeg0, 'none', { ...lift, ...at(55, 8) })}>
        {blade}
      </div>
      <div className="afx-s" style={hand(60, 16, 1.5, m.secDeg, m.secDeg0, accent, at(60, 1.5))} />
      <div
        style={{
          position: 'absolute',
          left: X - 5,
          top: Y - 5,
          width: 10,
          height: 10,
          borderRadius: '50%',
          background: `radial-gradient(circle at 35% 30%, ${lit}, ${gold} 55%, ${shade})`,
          boxShadow: `0 1px 2px ${BLACK(0.45)}`,
        }}
      />
      <div style={{ position: 'absolute', left: 156, top: 64, width: W, height: 56, display: 'flex', gap: GAP }}>
        {values.map((v, i) => (
          <span
            key={n - i}
            style={{
              flex: `${v.length} 1 0`,
              minWidth: 0,
              padding: 1.5,
              borderRadius: 5,
              background: `linear-gradient(135deg, ${lit}, ${gold} 45%, ${shade})`,
              boxShadow: `0 3px 7px ${m.night ? BLACK(0.5) : NAVY(0.2)}`,
            }}
          >
            <Swap
              v={v}
              on={moves(m)}
              play={pushUp}
              clip
              style={{
                display: 'block',
                height: 53,
                borderRadius: 3.5,
                textAlign: 'center',
                fontFamily: SERIF,
                fontSize: px,
                fontWeight: 400,
                lineHeight: '53px',
                fontVariantNumeric: 'lining-nums tabular-nums',
                color: i === n - 1 && n > 1 ? accent : t.ink,
                ...WINDOW[m.theme],
              }}
            />
          </span>
        ))}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 206,
          top: 132,
          width: 96,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: 5,
        }}
      >
        <span className={L} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <Lamp m={m} size={7} />
          <Kicker m={m} style={snug(m)} />
        </span>
        <EndLine m={m} brief px={13.5} style={{ maxWidth: 90, fontFamily: SERIF, color: t.ink, lineHeight: 1.15 }} />
      </div>
      <Crystal m={m} />
    </>
  );
}
