import { BLACK, HOUSING, NAVY, themed, type TThemed, WHITE } from '../art';
import { atRest, fitSize, moves, pushUp, Status, Swap } from '../change';
import { DISPLAY, EndLine, type IDrawProps, L, mono, PLATE } from '../kit';

const PANEL: TThemed<{ background: string; boxShadow: string }> = {
  light: { background: 'linear-gradient(180deg, #232A3C, #0B1020)', boxShadow: `inset 0 2px 5px ${BLACK(0.5)}` },
  dark: { background: 'linear-gradient(180deg, #050609, #0B0D13)', boxShadow: `inset 0 2px 8px ${BLACK(0.9)}` },
  oled: { background: '#050608', boxShadow: 'inset 0 0 0 1px #1A2236' },
};
const INK = '#EEF2FA';
const QUARTERS = [0, 1, 2, 3] as const;

// A gym scoreboard: minutes against seconds, with a lamp for each quarter of the session still to play.
export default function Scoreboard({ m }: IDrawProps) {
  const on = moves(m);
  const rest = atRest(m);
  const hours = m.h > 0 && !rest;
  const sides = [
    { k: hours ? 'HR' : 'MIN', v: rest ? '00' : m.ga },
    { k: hours ? 'MIN' : 'SEC', v: rest ? '00' : m.gb },
  ];
  const left = m.indef ? 4 : Math.ceil(m.ringFrac * 4);
  return (
    <>
      <Status m={m} style={{ position: 'absolute', left: 0, top: 16, width: 360 }} />
      <div
        className={PLATE}
        style={{
          position: 'absolute',
          left: 16,
          top: 48,
          width: 328,
          height: 204,
          borderRadius: 26,
          ...themed(m.theme, HOUSING),
        }}
      >
        {sides.map(({ k, v }, i) => (
          <div key={i} style={{ position: 'absolute', left: 16 + i * 158, top: 14, width: 138 }}>
            <span
              className={L}
              style={{ display: 'block', textAlign: 'center', marginBottom: 8, ...mono(13, '.22em', m.t.ink2) }}
            >
              {k}
            </span>
            <div
              style={{
                height: 118,
                borderRadius: 14,
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                ...themed(m.theme, PANEL),
              }}
            >
              <Swap
                v={v}
                on={on}
                play={pushUp}
                clip
                style={{
                  color: INK,
                  fontFamily: DISPLAY,
                  fontStretch: '100%',
                  fontSize: fitSize(v, 98, 126),
                  fontWeight: 700,
                  lineHeight: 1.05,
                  letterSpacing: '-0.03em',
                  fontVariantNumeric: 'tabular-nums',
                }}
              />
            </div>
          </div>
        ))}
        <span className="afx-blink" style={{ position: 'absolute', left: 160, top: 74, width: 8 }}>
          {[0, 28].map((y) => (
            <span
              key={y}
              style={{
                position: 'absolute',
                left: 0,
                top: y,
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: m.accent,
              }}
            />
          ))}
        </span>
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 16,
            display: 'flex',
            justifyContent: 'center',
            gap: 12,
          }}
        >
          {QUARTERS.map((q) => {
            const lit = q < left;
            return (
              <span
                key={q}
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: '50%',
                  background: lit
                    ? `radial-gradient(circle at 35% 30%, ${WHITE(0.6)}, transparent 50%), ${m.accent}`
                    : 'transparent',
                  boxShadow: `inset 0 0 0 1.5px ${lit ? m.accent : m.night ? WHITE(0.24) : NAVY(0.3)}`,
                }}
              />
            );
          })}
        </div>
      </div>
      <div style={{ position: 'absolute', left: 0, top: 270, width: 360, textAlign: 'center' }}>
        <EndLine m={m} px={15} />
      </div>
    </>
  );
}
