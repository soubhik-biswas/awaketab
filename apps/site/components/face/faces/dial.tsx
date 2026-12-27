import { BLACK, NAVY, plate, themed, type TThemed, WHITE } from '../art';
import { atRest, crossFade, EASE_OUT, Reading } from '../change';
import { CX, CY, f1, P, ticks } from '../geometry';
import { D, EndLine, fit, type IDrawProps, Kicker, PLATE, Svg } from '../kit';

const R = 122;
const KNOB = 62;
const KNOB_ART: TThemed<{ background: string; boxShadow: string }> = {
  light: {
    background: `radial-gradient(circle at 34% 24%, #FFFFFF, #E9EBF2 70%, #D5D9E3 100%)`,
    boxShadow: `0 10px 18px ${NAVY(0.2)}, inset 0 1px 0 #FFFFFF, 0 0 0 1px #C8CCD8`,
  },
  dark: {
    background: `radial-gradient(circle at 34% 24%, #343947, #1B1E27 70%, #111319 100%)`,
    boxShadow: `0 12px 22px ${BLACK(0.6)}, inset 0 1px 0 ${WHITE(0.14)}, 0 0 0 1px #0A0B0F`,
  },
  oled: { background: '#0A0B0F', boxShadow: '0 0 0 1px #252A36' },
};

// A safe's combination dial: it turns until the minutes left stand under the pointer.
export default function Dial({ m }: IDrawProps) {
  const rest = atRest(m);
  // Counted without wrapping at the hour, so the dial never spins back a whole turn.
  const deg = rest ? 0 : -(m.r / 60) * 6;
  return (
    <>
      <div
        className={PLATE}
        style={{
          position: 'absolute',
          left: CX - R,
          top: CY - R + 2,
          width: R * 2,
          height: R * 2,
          borderRadius: '50%',
          ...plate(m.theme, m.accent),
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 2,
          width: 360,
          height: 310,
          transformOrigin: `${CX}px ${CY}px`,
          transform: `rotate(${deg.toFixed(2)}deg)`,
          transition: `transform .9s ${EASE_OUT}`,
        }}
      >
        <Svg>
          <path
            className={D}
            d={ticks(107, 115, 60, (i) => i % 5 !== 0)}
            strokeWidth={1.6}
            style={{ stroke: m.t.ink2 }}
          />
          <path d={ticks(103, 115, 12)} strokeWidth={3} strokeLinecap="round" style={{ stroke: m.t.ink }} />
          {Array.from({ length: 12 }, (_, i) => {
            const [x, y] = P(86, i * 30);
            return (
              <text
                key={i}
                className={D}
                x={f1(x)}
                y={f1(y)}
                textAnchor="middle"
                dominantBaseline="central"
                transform={`rotate(${i * 30} ${f1(x)} ${f1(y)})`}
                fontSize={18}
                fontWeight={600}
                style={{ fill: m.t.ink }}
              >
                {i * 5}
              </text>
            );
          })}
        </Svg>
      </div>
      <div
        style={{
          position: 'absolute',
          left: CX - KNOB,
          top: CY - KNOB + 2,
          width: KNOB * 2,
          height: KNOB * 2,
          borderRadius: '50%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
          ...themed(m.theme, KNOB_ART),
        }}
      >
        <Reading
          m={m}
          play={crossFade}
          style={{ fontSize: fit(m, m.long ? 28 : 38, 24), fontWeight: 700, letterSpacing: '-0.04em' }}
        />
        <Kicker m={m} color={m.accent} />
      </div>
      <Svg>
        <path
          d={`M${CX - 11} 12 H${CX + 11} L${CX} 38 Z`}
          strokeWidth={3}
          strokeLinejoin="round"
          style={{ fill: m.hollow ? m.t.ground : m.accent, stroke: m.accent }}
        />
      </Svg>
      <div style={{ position: 'absolute', left: 0, top: 288, width: 360, textAlign: 'center' }}>
        <EndLine m={m} px={14} />
      </div>
    </>
  );
}
