import type { CSSProperties } from 'react';
import { BLACK, NAVY, onAccent, type TThemed, WHITE } from '../art';
import { crossFade, fitSize, Reading } from '../change';
import { alpha, arc, sectorPath, ticks } from '../geometry';
import { column, D, DISPLAY, EndLine, type IDrawProps, Kicker, Svg } from '../kit';

const R = 128;
const MINOR = ticks(134, 139, 60, (i) => i % 5 !== 0);
const MAJOR = ticks(133, 141, 12);
const round: CSSProperties = {
  position: 'absolute',
  left: 180 - R,
  top: 155 - R,
  width: R * 2,
  height: R * 2,
  borderRadius: '50%',
};
// The bed the disc lies in.
const BED: TThemed<CSSProperties> = {
  light: { background: '#E6E8F0', boxShadow: `inset 0 3px 8px ${NAVY(0.14)}` },
  dark: { background: '#090A0E', boxShadow: `inset 0 4px 12px ${BLACK(0.8)}, 0 1px 0 ${WHITE(0.06)}` },
  oled: { background: '#07090E' },
};

function Words({ m, ink, ink2, mark }: IDrawProps & { ink: string; ink2: string; mark: string }) {
  return (
    <div style={column(6)}>
      <Kicker m={m} color={ink2} />
      <Reading
        m={m}
        play={crossFade}
        mark={mark}
        style={{
          fontFamily: DISPLAY,
          fontStretch: '112%',
          fontSize: fitSize(m.digits, 80, 226, 0.67),
          fontWeight: 800,
          letterSpacing: '-0.045em',
          color: ink,
        }}
      />
      <EndLine m={m} px={14} style={{ color: ink2, maxWidth: 190, textAlign: 'center', lineHeight: 1.15 }} />
    </div>
  );
}

// One solid disc across the whole dial, shrinking toward 12; the type turns inside out where the disc passes under it.
export default function Disc({ m }: IDrawProps) {
  const { t } = m;
  const deg = 360 * m.ringFrac;
  const c = m.heatT(m.frac);
  // Only a held screen gets the solid disc; every other state is a tint with an outlined rim.
  const solid = m.awake;
  const cut = `conic-gradient(#000 0deg ${deg.toFixed(2)}deg, transparent ${deg.toFixed(2)}deg 360deg)`;
  const masked: CSSProperties = {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 360,
    height: 310,
    WebkitMaskImage: cut,
    maskImage: cut,
  };
  const over = onAccent(m.night);
  const words = <Words m={m} ink={m.st === 'up' ? t.ink2 : t.ink} ink2={t.ink2} mark={solid ? c : m.accent} />;
  return (
    <>
      <div style={{ ...round, ...BED[m.theme] }} />
      <Svg>
        <path className={D} d={MINOR} strokeWidth="1.2" opacity=".55" style={{ stroke: t.ink2 }} />
        <path d={MAJOR} strokeWidth="2.6" strokeLinecap="round" style={{ stroke: t.ink }} />
      </Svg>
      {solid && m.theme !== 'oled' && deg < 355 && (
        <div className={D} style={{ ...round, overflow: 'hidden' }}>
          <svg width={R * 2} height={R * 2} viewBox={`${180 - R} ${155 - R} ${R * 2} ${R * 2}`} aria-hidden="true">
            <path
              d={sectorPath(0, R, 0, deg)}
              transform="translate(-3 4)"
              style={{ fill: m.night ? BLACK(0.45) : NAVY(0.12) }}
            />
          </svg>
        </div>
      )}
      {solid && words}
      {deg > 0 && (
        <div style={masked}>
          <div
            style={{
              ...round,
              background: solid
                ? `radial-gradient(circle at 34% 18%, ${WHITE(m.night ? 0.2 : 0.12)}, transparent 62%), ${c}`
                : alpha(m.accent, m.night ? 0x2b : 0x1f),
              boxShadow: solid ? `inset 0 1px 0 ${WHITE(0.35)}, inset 0 -2px 0 ${BLACK(0.12)}` : 'none',
            }}
          />
          {solid && <Words m={m} ink={over} ink2={over} mark={over} />}
        </div>
      )}
      {!solid && (
        <>
          <Svg>
            <path
              d={arc(R - 2, 0, deg)}
              fill="none"
              strokeWidth="4"
              strokeDasharray={m.st === 'starting' ? '8 8' : undefined}
              style={{ stroke: m.accent }}
            />
          </Svg>
          {words}
        </>
      )}
    </>
  );
}
