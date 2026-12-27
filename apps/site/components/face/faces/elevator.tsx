import { BLACK, NAVY, themed, type TThemed } from '../art';
import { fitSize, minuteAway, moves, parts, Status, Swap, type TPlay } from '../change';
import { alpha } from '../geometry';
import { D, EndLine, type IDrawProps, PLATE } from '../kit';

const STEEL: TThemed<{ background: string; boxShadow: string }> = {
  light: {
    background: 'linear-gradient(105deg, #F6F7FA 0%, #DDE0E8 38%, #F1F2F6 62%, #D3D7E1 100%)',
    boxShadow: `0 20px 36px ${NAVY(0.14)}, 0 0 0 1px #C9CDD9, inset 0 1px 0 #FFFFFF`,
  },
  dark: {
    background: 'linear-gradient(105deg, #2A2E39 0%, #181B22 38%, #262A34 62%, #14161C 100%)',
    boxShadow: `0 26px 50px ${BLACK(0.55)}, 0 0 0 1px #343947`,
  },
  oled: { background: '#07080B', boxShadow: '0 0 0 1px #1F2531' },
};
// The indicator is a dark glass in every theme, like the real one, so the figures stay lit.
const GLASS = 'linear-gradient(180deg, #0B0D13, #050609)';
const DIM = '#EEF2FA';

const travel: TPlay = (now, old) => {
  const o = { duration: 900, easing: 'cubic-bezier(.45,0,.15,1)' };
  now.animate([{ transform: 'translateY(95%)' }, { transform: 'none' }], o);
  old.animate(
    [
      { transform: 'none', opacity: 1 },
      { transform: 'translateY(-95%)', opacity: 1 },
    ],
    o,
  );
};

// A lift going down a floor a minute, with the next floor already showing at the edge of the glass.
export default function Elevator({ m }: IDrawProps) {
  const { a, b } = parts(m);
  const next = b ? minuteAway(m, m.indef ? 1 : -1) : '';
  const fs = fitSize(a, 112, 142);
  const steel = themed(m.theme, STEEL);
  // The glass stays dark by day, so the state colour takes its night value there.
  const lamp = m.night ? m.accent : `color-mix(in srgb, ${m.accent} 55%, #FFFFFF)`;
  return (
    <>
      <Status m={m} style={{ position: 'absolute', left: 0, top: 16, width: 360 }} />
      <div
        className={PLATE}
        style={{ position: 'absolute', left: 42, top: 46, width: 276, height: 208, borderRadius: 28, ...steel }}
      >
        <div
          style={{
            position: 'absolute',
            left: 16,
            top: 16,
            width: 244,
            height: 176,
            borderRadius: 18,
            overflow: 'hidden',
            background: GLASS,
            boxShadow: `inset 0 0 0 1px ${BLACK(0.8)}, inset 0 6px 18px ${BLACK(0.8)}`,
            color: DIM,
            lineHeight: 1,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 16,
              top: 0,
              width: 58,
              height: 176,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 18,
            }}
          >
            <svg className="afx-breath" width="40" height="36" viewBox="0 0 40 36" aria-hidden="true">
              <path d={m.indef ? 'M20 2 L38 34 H2 Z' : 'M2 2 H38 L20 34 Z'} style={{ fill: lamp }} />
            </svg>
            {b && <span style={{ fontSize: 32, fontWeight: 600, color: lamp }}>{b}</span>}
          </div>
          <div style={{ position: 'absolute', left: 82, top: 0, width: 154, height: 176, overflow: 'hidden' }}>
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 24,
                width: 154,
                textAlign: 'center',
                fontSize: fs,
                fontWeight: 700,
                letterSpacing: '-0.04em',
              }}
            >
              <Swap v={a} on={moves(m)} play={travel} style={{ height: 112, lineHeight: '112px' }} />
            </div>
            <span
              className={D}
              style={{
                position: 'absolute',
                left: 0,
                top: 140,
                width: 154,
                textAlign: 'center',
                fontSize: fs,
                fontWeight: 700,
                letterSpacing: '-0.04em',
                opacity: 0.22,
              }}
            >
              {next}
            </span>
          </div>
          <div
            className="af-tr"
            style={{
              position: 'absolute',
              left: 0,
              bottom: 0,
              height: 4,
              width: m.indef ? '100%' : m.fracPct,
              background: lamp,
              boxShadow: `0 0 10px ${alpha(lamp, 0x80)}`,
            }}
          />
        </div>
      </div>
      <div style={{ position: 'absolute', left: 0, top: 270, width: 360, textAlign: 'center' }}>
        <EndLine m={m} px={15} />
      </div>
    </>
  );
}
