import type { CSSProperties } from 'react';
import { BLACK, NAVY, type TThemed, WHITE } from '../art';
import { crossFade, fitSize, moves, parts, pushUp, Swap } from '../change';
import { alpha, arc, CX, CY, f1, P, ticks } from '../geometry';
import { D, DialLabel, DISPLAY, EndLine, hand, type IDrawProps, Kicker, L, MONO, Svg } from '../kit';
import { Applied, Crystal, Lamp, METAL, snug } from './analog-dial';

const MINOR = ticks(133, 138, 60, (i) => i % 5 !== 0);
const MAJOR = ticks(131, 139, 12);
// The numerals of the left half; the readout panel takes the place of the others.
const NUMERALS = [30, 35, 40, 45, 50, 55, 60];
const COUNTER_X = 121;
const MIN_Y = 110;
const SEC_Y = 200;
const COUNTER_R = 35;
const counterTicks = (cy: number): string =>
  ticks(29, 32.5, 12, (i) => i % 3 !== 0, COUNTER_X, cy) + ticks(25, 32.5, 4, () => true, COUNTER_X, cy);
const COUNTER_TICKS = counterTicks(MIN_Y) + counterTicks(SEC_Y);
const TAPER = 'polygon(34% 0, 66% 0, 100% 76%, 100% 100%, 0 100%, 0 76%)';
// The right half of the dial, cut straight beside the pivot; its stroke rounds the two sharp corners.
const PANEL = 'M199 34.6A122 122 0 0 1 199 275.4Z';

const MATTE: TThemed<string | null> = {
  light: `radial-gradient(ellipse 85% 65% at 30% 14%, ${WHITE(0.95)}, transparent 70%), radial-gradient(circle closest-side, transparent 72%, ${NAVY(0.07)})`,
  dark: `radial-gradient(ellipse 85% 65% at 30% 14%, ${WHITE(0.07)}, transparent 70%), radial-gradient(circle closest-side, transparent 72%, ${BLACK(0.3)})`,
  oled: null,
};
// Counters in the opposite tone to the dial, as on a racing chronograph; dimmed on OLED, which stays on for hours.
interface ICounter {
  ground: string;
  groove: string;
  ink: string;
  soft: string;
  wall: string;
}
const COUNTER: TThemed<ICounter> = {
  light: {
    ground: '#171C2B',
    groove: WHITE(0.06),
    ink: '#F4F6FA',
    soft: '#9AA4BA',
    wall: `inset 1px 3px 6px ${BLACK(0.6)}, 0 1px 0 #FFFFFF`,
  },
  dark: {
    ground: '#E4E8EF',
    groove: NAVY(0.07),
    ink: '#0B1020',
    soft: '#5A6378',
    wall: `inset 1px 3px 6px ${NAVY(0.45)}, 0 1px 0 ${WHITE(0.12)}`,
  },
  oled: { ground: '#1B1F29', groove: WHITE(0.05), ink: '#EEF2FA', soft: '#8993A8', wall: 'none' },
};
interface IPanel {
  fill: string;
  edge: string;
  drop: string;
}
const PANEL_ART: TThemed<IPanel> = {
  light: { fill: '#FFFFFF', edge: '#CDD1DD', drop: NAVY(0.16) },
  dark: { fill: '#06070B', edge: '#333947', drop: BLACK(0.55) },
  oled: { fill: '#000000', edge: '#262C39', drop: 'transparent' },
};

// A racing chronograph cut in two: contrasting minute and second counters on the left, the time left on the right.
export default function Chrono({ m }: IDrawProps) {
  const { t, accent, theme } = m;
  const k = METAL[theme];
  const c = COUNTER[theme];
  const panel = PANEL_ART[theme];
  const matte = MATTE[theme];
  const { a, b } = parts(m);
  // A whole hour reads as a full counter, not an empty one.
  const rest = m.shownSec % 3600;
  const minDeg = m.shownSec > 0 && rest === 0 ? 360 : rest / 10;
  const counter = (cy: number): CSSProperties => ({
    position: 'absolute',
    left: COUNTER_X - COUNTER_R,
    top: cy - COUNTER_R,
    width: COUNTER_R * 2,
    height: COUNTER_R * 2,
    borderRadius: '50%',
    background: `repeating-radial-gradient(circle, ${c.groove} 0 1px, transparent 1px 2.6px), ${c.ground}`,
    boxShadow: c.wall,
  });
  const small = (cy: number): CSSProperties => ({ left: COUNTER_X - 2.5, top: cy - 28, clipPath: TAPER });
  const [ex, ey] = P(40, minDeg, COUNTER_X, MIN_Y);
  const on = moves(m);
  // Labels raised to the on-screen minimum need some of the figures' room.
  const [aPx, bPx] = m.LMIN > 0 ? [62, 32] : [80, 44];
  return (
    <>
      {matte && (
        <div
          className={D}
          style={{
            position: 'absolute',
            left: 40,
            top: 15,
            width: 280,
            height: 280,
            borderRadius: '50%',
            background: matte,
          }}
        />
      )}
      <Svg>
        <path className={D} d={MINOR} strokeWidth="1.2" opacity=".65" style={{ stroke: t.ink2 }} />
        <Applied m={m} d={MAJOR} w={3.4} />
        <circle cx={COUNTER_X} cy={MIN_Y} r="40" fill="none" strokeWidth="4" style={{ stroke: t.track }} />
        <path
          d={arc(40, 0, minDeg, COUNTER_X, MIN_Y)}
          fill="none"
          strokeWidth="4"
          strokeLinecap="round"
          style={{ stroke: accent }}
        />
        {minDeg > 0 && <circle cx={f1(ex)} cy={f1(ey)} r="4" style={{ fill: accent }} />}
      </Svg>
      <div style={counter(MIN_Y)} />
      <div style={counter(SEC_Y)} />
      <Svg>
        <path className={D} d={COUNTER_TICKS} strokeWidth="1.4" style={{ stroke: c.soft }} />
      </Svg>
      {NUMERALS.map((n) => (
        <DialLabel
          key={n}
          m={m}
          text={String(n)}
          rr={120}
          deg={n * 6}
          fs={13}
          color={t.ink}
          extra={{ fontFamily: MONO, fontWeight: 600, letterSpacing: '-0.02em' }}
        />
      ))}
      <div style={hand(28, 9, 5, minDeg, minDeg, c.ink, small(MIN_Y))} />
      <div className="afx-s" style={hand(28, 9, 5, m.secDeg, m.secDeg0, c.ink, small(SEC_Y))} />
      {[MIN_Y, SEC_Y].map((cy) => (
        <div
          key={cy}
          style={{
            position: 'absolute',
            left: COUNTER_X - 4,
            top: cy - 4,
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: accent,
            border: `2px solid ${c.ink}`,
          }}
        />
      ))}
      <div
        className="afx-s"
        style={hand(137, 30, 3, m.secDeg, m.secDeg0, accent, { boxShadow: `1px 3px 4px ${k.drop}`, opacity: m.liveOp })}
      >
        <span
          style={{
            position: 'absolute',
            left: -3,
            bottom: 0,
            width: 9,
            height: 16,
            borderRadius: 4,
            background: accent,
          }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          left: CX - 8,
          top: CY - 8,
          width: 16,
          height: 16,
          borderRadius: '50%',
          background: `radial-gradient(circle at 36% 32%, ${WHITE(0.6)} 0 12%, transparent 46%), radial-gradient(circle, ${accent} 0 3.5px, ${k.body} 4px)`,
          boxShadow: `0 2px 4px ${k.drop}`,
        }}
      />
      <Svg>
        <path
          d={PANEL}
          transform="translate(-2 3)"
          strokeWidth="9"
          strokeLinejoin="round"
          style={{ fill: panel.drop, stroke: panel.drop }}
        />
        <path d={PANEL} strokeWidth="8" strokeLinejoin="round" style={{ fill: panel.edge, stroke: panel.edge }} />
        <path d={PANEL} strokeWidth="6" strokeLinejoin="round" style={{ fill: panel.fill, stroke: panel.fill }} />
        <path
          d="M200.5 60V250"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={m.hollow ? '5 6' : undefined}
          style={{ stroke: alpha(accent, 0xcc) }}
        />
      </Svg>
      <div
        style={{
          position: 'absolute',
          left: 208,
          top: 55,
          width: 100,
          height: 200,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          justifyContent: 'center',
          fontFamily: DISPLAY,
          fontWeight: 700,
          lineHeight: 1,
          letterSpacing: '-0.045em',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        <span className={L} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <Lamp m={m} size={7} />
          <Kicker
            m={m}
            style={{ fontWeight: 500, ...snug(m), ...(m.topWord.length > 7 && { maxWidth: 60, whiteSpace: 'normal' }) }}
          />
        </span>
        <Swap v={a} on={on} play={pushUp} clip style={{ fontSize: fitSize(a, aPx, 90, 0.59) }} />
        {b && <Swap v={b} on={on} play={crossFade} style={{ marginTop: -3, fontSize: bPx, color: accent }} />}
        <EndLine
          m={m}
          brief
          px={12}
          style={{
            maxWidth: 64,
            marginTop: 7,
            fontFamily: 'var(--font-inter), var(--font-script, system-ui), sans-serif',
            fontWeight: 500,
            lineHeight: 1.15,
            letterSpacing: 0,
            textWrap: 'balance',
          }}
        />
      </div>
      <Crystal m={m} />
    </>
  );
}
