import type { CSSProperties } from 'react';
import { BLACK, NAVY, type TThemed, WHITE } from '../art';
import { EASE_OUT, fitSize, pushUp, Reading, Status } from '../change';
import { alpha, f1 } from '../geometry';
import { D, DISPLAY, EndLine, type IDrawProps, PLATE } from '../kit';

const DROP: TThemed<string> = {
  light: `0 18px 34px -6px ${NAVY(0.18)}`,
  dark: `0 24px 44px -6px ${BLACK(0.6)}`,
  oled: 'none',
};
const EDGE: TThemed<string> = {
  light: 'inset 0 0 0 1px #CFD0DE, inset 0 1px 0 #FFFFFF',
  dark: `inset 0 0 0 1px #2C313E, inset 0 1px 0 ${WHITE(0.1)}`,
  oled: 'inset 0 0 0 1px #252D40',
};
const PAPER: TThemed<string> = {
  light: 'linear-gradient(180deg, #FFFFFF, #F7F7FB)',
  dark: 'linear-gradient(180deg, #171A22, #12151C)',
  oled: '#000000',
};
const STUB: TThemed<string> = {
  light: 'linear-gradient(180deg, #F5F5FA, #ECEDF4)',
  dark: 'linear-gradient(180deg, #11141B, #0C0E13)',
  oled: '#000000',
};
// The ground a resting aircraft is cut from, close to the paper at that height.
const HOLE: TThemed<string> = { light: '#FCFCFE', dark: '#15181F', oled: '#000000' };

const LEFT = 18;
const TOP = 22;
const W = 324;
const PASS_H = 136;
const STUB_H = 130;
// Half-circles punched through both edges at the perforation, so the page behind shows in them.
const punched = (y: string): CSSProperties => {
  const hole = (x: string) => `radial-gradient(circle at ${x} ${y}, transparent 10px, #000 10.5px)`;
  const image = `${hole('0')}, ${hole('100%')}`;
  return {
    WebkitMaskImage: image,
    maskImage: image,
    WebkitMaskSize: '50% 100%',
    maskSize: '50% 100%',
    WebkitMaskPosition: 'left top, right top',
    maskPosition: 'left top, right top',
    WebkitMaskRepeat: 'no-repeat',
    maskRepeat: 'no-repeat',
  };
};

// The route is a quadratic curve from (30, 84) to (294, 84) that climbs 55 px at its middle.
const X1 = 30;
const SPAN = 264;
const BASE = 84;
const CLIMB = 110;
const ROUTE = `M${X1} ${BASE} Q${X1 + SPAN / 2} ${BASE - CLIMB} ${X1 + SPAN} ${BASE}`;
const PLANE =
  'M14 0C14 -1.7 11 -2.3 8 -2.3L3.5 -2.3L-3 -12L-6 -12L-3 -2.3L-8 -2.3L-11 -6L-13.4 -6L-11.6 0L-13.4 6L-11 6L-8 2.3L-3 2.3L-6 12L-3 12L3.5 2.3L8 2.3C11 2.3 14 1.7 14 0Z';

// Bar and gap widths of the printed code on the stub.
const CODE = [2, 2, 1, 1, 3, 2, 1, 2, 1, 1, 2, 3, 1, 1, 4, 2, 1, 2, 2, 1, 1, 1, 3, 2, 1, 1, 2, 2, 1, 3, 1, 1, 2, 1, 4];
const CODE_W = CODE.reduce((sum, n) => sum + n, 0);
const CODE_D = CODE.reduce((at, n, i) => ({ x: at.x + n, d: i % 2 ? at.d : `${at.d}M${at.x} 0h${n}v20h-${n}z` }), {
  x: 0,
  d: '',
}).d;

// A boarding pass: the flight climbs from the time now to the end time, and the stub tears off on arrival.
export default function Timeline({ m }: IDrawProps) {
  const { t, accent, theme } = m;
  const idle = m.st === 'idle';
  const up = m.st === 'up';
  // With no end the pass runs from the start to now, and the aircraft rests on now.
  const open = m.indef && !idle;
  const q = idle ? 0 : open ? 1 : 1 - m.frac;
  const x = X1 + SPAN * q;
  const y = BASE - 2 * CLIMB * q * (1 - q);
  const tilt = (Math.atan((-2 * CLIMB * (1 - 2 * q)) / SPAN) * 180) / Math.PI;
  const flown = `M${X1} ${BASE} Q${f1(X1 + (SPAN / 2) * q)} ${f1(BASE - CLIMB * q)} ${f1(x)} ${f1(y)}`;
  const hole = HOLE[theme];
  const time: CSSProperties = {
    position: 'absolute',
    top: 103,
    fontSize: 23,
    fontWeight: 700,
    letterSpacing: '-0.03em',
    lineHeight: 1,
    whiteSpace: 'nowrap',
    fontVariantNumeric: 'tabular-nums',
  };
  const pass: CSSProperties = { position: 'absolute', left: LEFT, top: TOP, width: W, height: PASS_H };
  const passR = '24px 24px 0 0';
  const stubR = '0 0 24px 24px';
  return (
    <>
      <div style={{ ...pass, borderRadius: passR, boxShadow: DROP[theme] }} />
      <div
        style={{
          ...pass,
          top: TOP + PASS_H,
          height: STUB_H,
          transformOrigin: '100% 0',
          transform: up ? 'translateY(5px) rotate(-1.6deg)' : 'none',
          transition: `transform 1.1s ${EASE_OUT}`,
        }}
      >
        <div style={{ position: 'absolute', inset: 0, borderRadius: stubR, boxShadow: DROP[theme] }} />
        <div
          className={PLATE}
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: stubR,
            overflow: 'hidden',
            background: STUB[theme],
            boxShadow: EDGE[theme],
            ...punched('0'),
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 20,
              top: 8,
              width: W - 40,
              height: STUB_H - 20,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <Reading
              m={m}
              play={pushUp}
              clip
              style={{
                fontFamily: DISPLAY,
                fontStretch: '112%',
                fontSize: fitSize(m.digits, 80, 286, 0.69),
                fontWeight: 700,
                letterSpacing: '-0.045em',
                justifyContent: 'flex-start',
                marginLeft: -3,
              }}
            />
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 14 }}>
              <EndLine m={m} px={15} style={{ lineHeight: 1.15, fontWeight: 500 }} />
              <svg
                className={D}
                width={CODE_W * 1.5}
                height="20"
                viewBox={`0 0 ${CODE_W} 20`}
                preserveAspectRatio="none"
                style={{ flex: '0 1 auto', minWidth: 0 }}
                aria-hidden="true"
              >
                <path d={CODE_D} style={{ fill: t.ink }} opacity=".7" />
              </svg>
            </div>
          </div>
        </div>
      </div>
      <div
        className={PLATE}
        style={{
          ...pass,
          borderRadius: passR,
          overflow: 'hidden',
          background: `radial-gradient(75% 100% at 50% 0%, ${alpha(accent, m.night ? 0x33 : 0x24)}, transparent), ${PAPER[theme]}`,
          boxShadow: EDGE[theme],
          ...punched('100%'),
        }}
      >
        <svg
          style={{ position: 'absolute', left: 0, top: 0 }}
          width={W}
          height={PASS_H}
          viewBox={`0 0 ${W} ${PASS_H}`}
          fill="none"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d={ROUTE} strokeWidth="2" strokeDasharray="0.1 7" style={{ stroke: t.ink2 }} />
          <path d={flown} strokeWidth="3" style={{ stroke: accent }} />
          <circle cx={X1} cy={BASE} r="4.5" strokeWidth="2" style={{ fill: hole, stroke: t.ink2 }} />
          <circle cx={X1 + SPAN} cy={BASE} r="4.5" style={{ fill: accent }} />
          <g className="af-tr" style={{ transform: `translate(${f1(x)}px, ${f1(y)}px) rotate(${f1(tilt)}deg)` }}>
            <circle className="afx-pulse" r="16" opacity={m.liveOp * 0.3} style={{ fill: accent }} />
            <path d={PLANE} strokeWidth="7" strokeLinejoin="round" style={{ stroke: hole, fill: hole }} />
            <path
              d={PLANE}
              strokeWidth="1.8"
              strokeLinejoin="round"
              style={{ stroke: accent, fill: m.hollow ? hole : accent }}
            />
          </g>
        </svg>
        <Status
          m={m}
          style={{ position: 'absolute', left: 72, top: 62, width: 180, lineHeight: 1.1, whiteSpace: 'nowrap' }}
        />
        <span style={{ ...time, left: 20 }}>{open ? m.t12(m.nowSec - m.r) : m.nowShort}</span>
        <span style={{ ...time, right: 20, color: accent }}>{open ? m.nowShort : m.indef ? '∞' : m.endShort}</span>
        <div
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: 0,
            height: 2,
            backgroundImage: `linear-gradient(90deg, ${alpha(t.ink2, 0x73)} 0 5px, transparent 0)`,
            backgroundSize: '10px 2px',
          }}
        />
      </div>
    </>
  );
}
