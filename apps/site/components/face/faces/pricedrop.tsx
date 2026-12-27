import { themed, type TThemed } from '../art';
import { EASE_OUT, fitSize, minuteAway, moves, parts, Status, Swap, type TPlay } from '../change';
import { D, EndLine, type IDrawProps } from '../kit';

const drop: TPlay = (now, old) => {
  const o = { duration: 620, easing: EASE_OUT };
  now.animate(
    [
      { transform: 'translateY(-45%)', opacity: 0 },
      { transform: 'none', opacity: 1 },
    ],
    o,
  );
  old.animate([{ opacity: 1 }, { opacity: 0 }], { ...o, duration: 220 });
};
const tick: TPlay = (now, old) => {
  const o = { duration: 300, easing: EASE_OUT };
  now.animate([{ opacity: 0.2 }, { opacity: 1 }], o);
  old.animate([{ opacity: 0.6 }, { opacity: 0 }], o);
};

const TAG: TThemed<{ fill: string; edge: string; string: string }> = {
  light: { fill: '#FFFFFF', edge: '#CFD3DF', string: '#8B93A8' },
  dark: { fill: '#161922', edge: '#303542', string: '#6B7385' },
  oled: { fill: '#050609', edge: '#252A36', string: '#5C6475' },
};

// A price tag that only gets cheaper: the minute just gone is struck out beside the one left, the seconds are cents.
export default function PriceDrop({ m }: IDrawProps) {
  const on = moves(m);
  const { a, b } = parts(m);
  const was = b ? minuteAway(m, m.indef ? -1 : 1) : '';
  const tag = themed(m.theme, TAG);
  const fs = fitSize(a, 104, 150);
  return (
    <>
      <Status m={m} style={{ position: 'absolute', left: 0, top: 22, width: 360 }} />
      <svg
        style={{ position: 'absolute', left: 0, top: 0 }}
        width={360}
        height={310}
        viewBox="0 0 360 310"
        aria-hidden="true"
      >
        <path
          d="M62 82 H326 a18 18 0 0 1 18 18 V214 a18 18 0 0 1 -18 18 H62 a18 18 0 0 1 -13 -5.5 L14 170 a18 18 0 0 1 0 -26 L49 87.5 A18 18 0 0 1 62 82 Z"
          strokeWidth={1.5}
          style={{
            fill: tag.fill,
            stroke: tag.edge,
            filter: m.night ? undefined : 'drop-shadow(0 14px 20px rgba(11,16,32,.12))',
          }}
        />
        <circle cx={42} cy={157} r={9} style={{ fill: m.t.ground, stroke: tag.edge }} strokeWidth={2.5} />
        <path
          className={D}
          d="M42 157 C20 136 2 118 -2 76"
          fill="none"
          strokeWidth={2.5}
          strokeLinecap="round"
          style={{ stroke: tag.string }}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 97,
          width: 278,
          height: 120,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          lineHeight: 1,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {was && (
          <span style={{ position: 'relative', fontSize: a.length > 2 ? 22 : 36, fontWeight: 600, color: m.t.ink2 }}>
            {was}
            <span
              key={was}
              style={{
                position: 'absolute',
                left: -4,
                right: -4,
                top: '48%',
                height: 3,
                borderRadius: 2,
                background: m.t.ink2,
                transform: 'rotate(-9deg)',
              }}
            />
          </span>
        )}
        <span style={{ display: 'flex', alignItems: 'flex-start', gap: 4, color: m.accent }}>
          <Swap v={a} on={on} play={drop} style={{ fontSize: fs, fontWeight: 800, letterSpacing: '-0.04em' }} />
          {b && (
            <Swap
              v={b}
              on={on}
              play={tick}
              style={{ fontSize: Math.max(26, Math.round(fs * 0.38)), fontWeight: 700 }}
            />
          )}
        </span>
      </div>
      <div style={{ position: 'absolute', left: 0, top: 256, width: 360, textAlign: 'center' }}>
        <EndLine m={m} px={15} />
      </div>
    </>
  );
}
