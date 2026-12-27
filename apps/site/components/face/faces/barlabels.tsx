import { WHITE } from '../art';
import { atRest, crossFade, moves, Status, Swap } from '../change';
import { EndLine, type IDrawProps, L, mono } from '../kit';

const MAX = 136;

// Hours, minutes, seconds and the share left as a small bar chart, each bar carrying its own number.
export default function BarLabels({ m }: IDrawProps) {
  const on = moves(m);
  const rest = atRest(m);
  const bars = [
    ...(m.h > 0 && !rest ? [{ k: 'HR', v: String(m.h), f: m.h / Math.max(12, m.h) }] : []),
    { k: 'MIN', v: rest ? '0' : String(m.m), f: rest ? 0 : m.m / 60 },
    { k: 'SEC', v: rest ? '0' : String(m.s), f: rest ? 0 : m.s / 60 },
    ...(m.indef ? [] : [{ k: 'LEFT', v: m.pctLabel, f: m.frac }]),
  ];
  return (
    <>
      <Status m={m} style={{ position: 'absolute', left: 0, top: 18, width: 360 }} />
      <div
        style={{
          position: 'absolute',
          left: 30,
          top: 48,
          width: 300,
          height: 186,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          gap: 22,
          borderBottom: `2px solid ${m.t.ink2}`,
        }}
      >
        {bars.map(({ k, v, f }) => {
          const lead = k === bars[0]?.k;
          return (
            <div key={k} style={{ width: 56, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <Swap
                v={v}
                on={on}
                play={crossFade}
                style={{
                  fontSize: v.length > 3 ? 26 : 32,
                  fontWeight: 700,
                  lineHeight: 1,
                  letterSpacing: '-0.03em',
                  fontVariantNumeric: 'tabular-nums',
                }}
              />
              <div
                className="af-tr"
                style={{
                  width: 56,
                  height: Math.max(3, Math.round(f * MAX)),
                  borderRadius: '8px 8px 0 0',
                  background: lead ? m.accent : m.night ? '#C9D1E0' : m.t.ink,
                  boxShadow: `inset 0 1px 0 ${WHITE(0.35)}`,
                }}
              />
            </div>
          );
        })}
      </div>
      <div
        className={L}
        style={{
          position: 'absolute',
          left: 30,
          top: 242,
          width: 300,
          display: 'flex',
          justifyContent: 'center',
          gap: 22,
        }}
      >
        {bars.map(({ k }) => (
          <span key={k} style={{ width: 56, textAlign: 'center', ...mono(12, '.1em', m.t.ink2) }}>
            {k}
          </span>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 0, top: 272, width: 360, textAlign: 'center' }}>
        <EndLine m={m} px={15} />
      </div>
    </>
  );
}
