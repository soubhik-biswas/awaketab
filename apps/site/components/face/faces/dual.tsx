import type { CSSProperties } from 'react';
import { BLACK, NAVY, onAccent, type TThemed, WHITE } from '../art';
import { atRest, fitSize, pushUp, Reading, Status } from '../change';
import { alpha, arc, f1, P, ticks } from '../geometry';
import { D, EndLine, hand, type IDrawProps, L, lmin, PLATE, Svg } from '../kit';
import type { TFaceModel } from '../model';
import { minutesSpan } from './analog-dial';

// Two bezel-free discs as large as the artboard takes, one above each half of the reading.
const R = 78;
const LEFT = 94;
const RIGHT = 266;
const CY_DIAL = 110;
const RIM = R - 7;

// The first disc is white enamel by day and by night, and a black dial in a thin ring on OLED.
const ENAMEL: TThemed<{ background: string; boxShadow: string; ink: string }> = {
  light: {
    background: 'radial-gradient(circle at 34% 22%, #FFFFFF, #F4F5F9 62%, #E2E5EE 100%)',
    boxShadow: `0 16px 28px ${NAVY(0.16)}, 0 0 0 1px #D4D7E1, inset 0 1px 0 #FFFFFF`,
    ink: '#0B1020',
  },
  dark: {
    background: 'radial-gradient(circle at 34% 22%, #F7F8FB, #DDE2EC 58%, #B4BDCE 100%)',
    boxShadow: `0 18px 32px ${BLACK(0.6)}, inset 0 1px 0 #FFFFFF`,
    ink: '#0B1020',
  },
  oled: { background: '#000000', boxShadow: 'inset 0 0 0 2px #3A4252', ink: '#EEF2FA' },
};

interface IDial {
  m: TFaceModel;
  cx: number;
  sec: number | null;
  lit: boolean;
  // The dial of the present moment carries the second hand.
  now: boolean;
  from?: number;
  span?: number;
}

function Dial({ m, cx, sec, lit, now, from = 0, span = 0 }: IDial) {
  const { accent } = m;
  const enamel = ENAMEL[m.theme];
  // Awake fills the second disc with the state colour; anything else leaves it an open ring. OLED keeps it dim.
  const solid = !m.hollow && m.theme !== 'oled';
  const ink = !lit ? enamel.ink : solid ? onAccent(m.night) : accent;
  const disc: CSSProperties = !lit
    ? { background: enamel.background, boxShadow: enamel.boxShadow }
    : solid
      ? {
          background: `radial-gradient(circle at 34% 22%, ${WHITE(m.night ? 0.34 : 0.22)}, transparent 58%), ${accent}`,
          boxShadow: m.night ? `0 18px 32px ${BLACK(0.6)}` : `0 16px 28px ${NAVY(0.2)}`,
        }
      : { background: m.hollow ? 'transparent' : alpha(accent, 0x26), boxShadow: `inset 0 0 0 2px ${accent}` };
  const at = (len: number, tail: number, w: number, deg: number): CSSProperties =>
    hand(len, tail, w, deg, deg, ink, { left: cx - w / 2, top: CY_DIAL - len, borderRadius: w / 4 });
  const [ex, ey] = P(RIM, from + span, cx, CY_DIAL);
  return (
    <>
      <div
        className={PLATE}
        style={{
          position: 'absolute',
          left: cx - R,
          top: CY_DIAL - R,
          width: R * 2,
          height: R * 2,
          borderRadius: '50%',
          ...disc,
        }}
      />
      <Svg>
        <path
          d={ticks(lit ? 50 : 56, lit ? 62 : 70, 12, undefined, cx, CY_DIAL)}
          strokeWidth="4.5"
          style={{ stroke: ink }}
        />
        {!lit && (
          <path
            className={D}
            d={ticks(65, 70, 60, (i) => i % 5 !== 0, cx, CY_DIAL)}
            strokeWidth="1.4"
            opacity=".7"
            style={{ stroke: ink }}
          />
        )}
        {lit && (
          <circle cx={cx} cy={CY_DIAL} r={RIM} fill="none" strokeWidth="6" opacity=".18" style={{ stroke: ink }} />
        )}
        {span > 0 && (
          <>
            <path d={arc(RIM, from, from + span, cx, CY_DIAL)} fill="none" strokeWidth="6" style={{ stroke: ink }} />
            <circle cx={f1(ex)} cy={f1(ey)} r="5" style={{ fill: ink }} />
          </>
        )}
      </Svg>
      {sec !== null && (
        <>
          <div style={at(38, 13, 9, ((sec / 3600) % 12) * 30)} />
          <div style={at(58, 13, 6.5, ((sec / 60) % 60) * 6)} />
        </>
      )}
      {now && (
        <div
          className={`afx-s ${D}`}
          style={hand(52, 18, 2, m.secDeg, m.secDeg0, lit ? ink : m.accent, { left: cx - 1, top: CY_DIAL - 52 })}
        >
          <span
            style={{
              position: 'absolute',
              left: -4,
              top: -2,
              width: 10,
              height: 10,
              borderRadius: '50%',
              background: 'inherit',
            }}
          />
        </div>
      )}
      <span
        style={{
          position: 'absolute',
          left: cx - 6,
          top: CY_DIAL - 6,
          width: 12,
          height: 12,
          borderRadius: '50%',
          background: now && !lit ? accent : ink,
        }}
      />
      <span
        className={L}
        style={{
          position: 'absolute',
          left: cx - 80,
          top: 3,
          width: 160,
          textAlign: 'center',
          whiteSpace: 'nowrap',
          fontSize: lmin(15),
          fontWeight: 600,
          fontVariantNumeric: 'tabular-nums',
          color: lit ? accent : m.t.ink,
        }}
      >
        {sec === null ? '∞' : m.t12(sec)}
      </span>
    </>
  );
}

// Two bold railway dials: the time now in white enamel and the time it ends in the state colour. The band on the
// second runs from this minute to its own; with no end the dials are the start and now.
export default function Dual({ m }: IDrawProps) {
  const open = m.indef && m.st !== 'idle';
  const start = open ? m.nowSec - m.r : m.nowSec;
  const end = open ? m.nowSec : atRest(m) ? null : m.endSec;
  const tick = m.digits.lastIndexOf(':');
  return (
    <>
      <Dial m={m} cx={LEFT} sec={start} lit={false} now={!open} />
      <Dial
        m={m}
        cx={RIGHT}
        sec={end}
        lit
        now={open}
        from={((start / 60) % 60) * 6}
        span={open ? Math.min(360, m.r / 10) : minutesSpan(m)}
      />
      <div style={{ position: 'absolute', left: 0, top: 187, width: 360 }}>
        <Reading
          m={m}
          play={pushUp}
          clip
          cell={(i) => (tick > 0 && i > tick ? { color: m.accent } : {})}
          style={{
            height: 86,
            alignItems: 'center',
            fontSize: fitSize(m.digits, 86, 330),
            fontWeight: 700,
            letterSpacing: '-0.03em',
          }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 268,
          width: 360,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 1,
        }}
      >
        <Status m={m} />
        <EndLine m={m} px={14} />
      </div>
    </>
  );
}
