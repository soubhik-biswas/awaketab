import { plate, themed, type TThemed } from '../art';
import { crossFade, Reading } from '../change';
import { alpha, arc, CX, CY, sectorPath, ticks } from '../geometry';
import { D, DialLabel, EndLine, fit, hand, type IDrawProps, Kicker, PLATE, Svg, windowAt } from '../kit';

const METAL: TThemed<readonly [string, string, string]> = {
  light: ['#A9B0C0', '#F7F8FB', '#9AA2B4'],
  dark: ['#343946', '#99A1B3', '#262A34'],
  oled: ['#20242D', '#697081', '#171A21'],
};
const R = 104;

// A pocket stopwatch: the lit sector is the minutes left and the hand runs the seconds.
export default function Stopwatch({ m }: IDrawProps) {
  const [a, b, c] = themed(m.theme, METAL);
  const metal = `linear-gradient(90deg, ${a}, ${b} 45%, ${c})`;
  // Whole hours fill the dial; the figures below carry them.
  const deg = m.h > 0 ? 360 : (m.shownSec / 3600) * 360;
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: CX - 19,
          top: 0,
          width: 38,
          height: 30,
          borderRadius: '50%',
          border: `5px solid ${a}`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: CX - 13,
          top: 20,
          width: 26,
          height: 18,
          borderRadius: 5,
          background: metal,
        }}
      />
      <div style={{ position: 'absolute', left: CX - 8, top: 36, width: 16, height: 14, background: metal }} />
      <div
        style={{
          position: 'absolute',
          left: CX + 76,
          top: CY - 97,
          width: 16,
          height: 20,
          borderRadius: 4,
          background: metal,
          transform: 'rotate(45deg)',
        }}
      />
      <div
        className={PLATE}
        style={{
          position: 'absolute',
          left: CX - R,
          top: CY - R,
          width: R * 2,
          height: R * 2,
          borderRadius: '50%',
          ...plate(m.theme, m.accent),
        }}
      />
      <Svg>
        <path d={sectorPath(0, 84, 0, deg)} style={{ fill: alpha(m.accent, 0x2e) }} />
        <path d={arc(84, 0, deg)} fill="none" strokeWidth={4} style={{ stroke: m.accent }} />
        <path className={D} d={ticks(90, 97, 60, (i) => i % 5 !== 0)} strokeWidth={1.4} style={{ stroke: m.t.ink2 }} />
        <path d={ticks(87, 97, 12)} strokeWidth={3} strokeLinecap="round" style={{ stroke: m.t.ink }} />
      </Svg>
      {[60, 15, 30, 45].map((n, i) => (
        <DialLabel
          key={n}
          m={m}
          text={String(n)}
          rr={70}
          deg={i * 90}
          fs={16}
          color={m.t.ink}
          extra={{ fontWeight: 600 }}
        />
      ))}
      <div style={{ position: 'absolute', left: CX - 60, top: CY - 46, width: 120, textAlign: 'center' }}>
        <Kicker m={m} color={m.accent} />
      </div>
      <div
        className={m.live ? 'afx-s' : undefined}
        style={hand(82, 20, 3, m.secDeg, m.secDeg0, m.accent, { borderRadius: 2 })}
      />
      <div
        style={{
          position: 'absolute',
          left: CX - 7,
          top: CY - 7,
          width: 14,
          height: 14,
          borderRadius: '50%',
          background: m.accent,
          boxShadow: `inset 0 0 0 4px ${m.t.ink}`,
        }}
      />
      <div
        style={{
          ...windowAt(CX, CY + 16, 92, 40),
          padding: '0 10px',
          borderRadius: 14,
          background: m.t.panel,
          boxShadow: `inset 0 0 0 1px ${m.t.line}`,
        }}
      >
        <Reading
          m={m}
          play={crossFade}
          style={{ fontSize: fit(m, m.long ? 25 : 32, 22), fontWeight: 700, letterSpacing: '-0.03em' }}
        />
      </div>
      <div style={{ position: 'absolute', left: 0, top: 280, width: 360, textAlign: 'center' }}>
        <EndLine m={m} px={15} />
      </div>
    </>
  );
}
