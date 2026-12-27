import { type CSSProperties, useId } from 'react';
import { BLACK, NAVY, type TThemed, WHITE } from '../art';
import { crossFade, fitSize, Reading } from '../change';
import { alpha, arc, CX, CY, f1, P, ticks } from '../geometry';
import { D, DISPLAY, EndLine, hand, type IDrawProps, Kicker, Svg } from '../kit';
import { Applied, band, Crystal, Lamp, METAL, minutesSpan, snug } from './analog-dial';

// A sunray finish: fine rays, bright along the light's axis and dark across it. Pure black stays black on OLED.
const SUNRAY: TThemed<string | null> = {
  light: `repeating-conic-gradient(${NAVY(0.022)} 0 1deg, transparent 1deg 2deg), conic-gradient(transparent, ${NAVY(0.07)} 45deg, transparent 90deg, ${WHITE(0.9)} 135deg, transparent 180deg, ${NAVY(0.07)} 225deg, transparent 270deg, ${WHITE(0.9)} 315deg, transparent)`,
  dark: `repeating-conic-gradient(${WHITE(0.022)} 0 1deg, transparent 1deg 2deg), conic-gradient(transparent, ${BLACK(0.32)} 45deg, transparent 90deg, ${WHITE(0.09)} 135deg, transparent 180deg, ${BLACK(0.32)} 225deg, transparent 270deg, ${WHITE(0.09)} 315deg, transparent)`,
  oled: null,
};
// The domed cap over the pivot: the hands come out from under it, so nothing ever crosses the reading.
const DOME = 70;
const CAP: TThemed<CSSProperties> = {
  light: {
    background: 'radial-gradient(circle at 34% 22%, #FFFFFF 0%, #FBFBFD 45%, #E6E8F0 100%)',
    boxShadow: `0 14px 26px ${NAVY(0.24)}, 0 3px 6px ${NAVY(0.14)}, 0 0 0 1px #D3D6E1, inset 0 1.5px 0 #FFFFFF, inset 0 -8px 16px ${NAVY(0.05)}`,
  },
  dark: {
    background: 'radial-gradient(circle at 34% 20%, #303644 0%, #191D26 44%, #0C0E14 100%)',
    boxShadow: `0 16px 30px ${BLACK(0.75)}, 0 3px 7px ${BLACK(0.5)}, 0 0 0 1px #3B4150, inset 0 1.5px 0 ${WHITE(0.2)}, inset 0 -10px 18px ${BLACK(0.35)}`,
  },
  oled: { background: '#000000', boxShadow: '0 0 0 1px #2B3243, 0 0 0 5px #000000' },
};
const TWELVE = 'M175 24V44M185 24V44';

// Real time on hands that come out from under a domed cap; the light on the rim is the time still ahead.
export default function Analog({ m }: IDrawProps) {
  const id = `af-an${useId().replace(/[^a-zA-Z0-9_-]/gu, '')}`;
  const { t, accent } = m;
  const k = METAL[m.theme];
  const span = minutesSpan(m);
  const end = m.minDeg + span;
  const [ex, ey] = P(135, end);
  const rays = SUNRAY[m.theme];
  // Marks between now and the end time are lit.
  const ahead = (deg: number): boolean => span > 0 && (deg - m.minDeg + 720) % 360 <= span;
  const hours = (lit: boolean): string => ticks(111, 131, 12, (i) => i !== 0 && ahead(i * 30) === lit);
  const minutes = (lit: boolean): string => ticks(124, 131, 60, (i) => i % 5 !== 0 && ahead(i * 6) === lit);
  const litHours = hours(true) + (ahead(0) ? TWELVE : '');
  const baton = `linear-gradient(90deg, ${k.edge} 0 1px, ${k.lit} 1px 50%, ${k.shade} 50%)`;
  const lift: CSSProperties = { borderRadius: 4, boxShadow: `2px 5px 8px ${k.drop}` };
  return (
    <>
      {rays && (
        <div
          className={D}
          style={{
            position: 'absolute',
            left: 40,
            top: 15,
            width: 280,
            height: 280,
            borderRadius: '50%',
            background: rays,
          }}
        />
      )}
      <Svg>
        <defs>
          <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r="138">
            <stop offset=".5" style={{ stopColor: accent, stopOpacity: 0 }} />
            <stop offset=".82" style={{ stopColor: accent, stopOpacity: m.night ? 0.16 : 0.12 }} />
            <stop offset="1" style={{ stopColor: accent, stopOpacity: m.night ? 0.5 : 0.36 }} />
          </radialGradient>
        </defs>
        <circle cx={CX} cy={CY} r="138" fill="none" strokeWidth="3" style={{ stroke: t.track }} />
        <path d={band(DOME, 137, m.minDeg, span)} fill={`url(#${id})`} />
        <path d={arc(138, m.minDeg, end)} fill="none" strokeWidth="3" style={{ stroke: accent }} />
        <path
          className={D}
          d={minutes(false)}
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity=".5"
          style={{ stroke: t.ink2 }}
        />
        <path className={D} d={minutes(true)} strokeWidth="1.4" strokeLinecap="round" style={{ stroke: accent }} />
        <Applied m={m} d={hours(false)} w={5.5} />
        {!ahead(0) && <Applied m={m} d={TWELVE} w={5.5} />}
        {m.night && (
          <path d={litHours} strokeWidth="11" strokeLinecap="round" style={{ stroke: alpha(accent, 0x2e) }} />
        )}
        <path d={litHours} strokeWidth="5.5" style={{ stroke: accent }} />
        {span > 0 && (
          <>
            <circle className="afx-pulse" cx={f1(ex)} cy={f1(ey)} r="8" opacity={m.haloOp} style={{ fill: accent }} />
            <circle cx={f1(ex)} cy={f1(ey)} r="6.5" strokeWidth="2.5" style={{ fill: accent, stroke: t.panel }} />
          </>
        )}
      </Svg>
      <div className="afx-h" style={hand(101, 0, 15, m.hourDeg, m.hourDeg0, baton, lift)} />
      <div className="afx-m" style={hand(127, 0, 10, m.minDeg, m.minDeg0, baton, lift)} />
      <div className="afx-s" style={hand(130, 0, 2, m.secDeg, m.secDeg0, accent)}>
        <span
          style={{
            position: 'absolute',
            left: -5,
            top: 32,
            width: 12,
            height: 12,
            borderRadius: '50%',
            border: `2.5px solid ${accent}`,
            background: t.panel,
          }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          left: CX - DOME,
          top: CY - DOME,
          width: DOME * 2,
          height: DOME * 2,
          borderRadius: '50%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
          textAlign: 'center',
          ...CAP[m.theme],
        }}
      >
        <Lamp m={m} />
        <Kicker m={m} style={{ maxWidth: 112, ...snug(m) }} />
        <Reading
          m={m}
          play={crossFade}
          style={{
            fontFamily: DISPLAY,
            fontSize: fitSize(m.digits, 46, 126, 0.6),
            fontWeight: 700,
            letterSpacing: '-0.03em',
          }}
        />
        <EndLine m={m} brief px={12} style={{ maxWidth: 104, lineHeight: 1.1, textWrap: 'balance' }} />
      </div>
      <Crystal m={m} />
    </>
  );
}
