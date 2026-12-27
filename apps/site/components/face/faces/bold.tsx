import { EASE_OUT, moves, Status, Swap, type TPlay } from '../change';
import { DISPLAY, EndLine, type IDrawProps } from '../kit';

const W = 324;
// Archivo at its narrowest and heaviest: a figure advances 0.44 em and stands 0.69 em tall.
const ADV = 0.44;
const CAP = 0.69;
const MARK = 22;

// The old figure is squeezed up against the top while the new one grows from the baseline, so the slot is never empty.
const squeeze: TPlay = (now, old) => {
  const o = { duration: 560, easing: EASE_OUT };
  now.style.transformOrigin = '50% 100%';
  old.style.transformOrigin = '50% 0';
  now.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], o);
  old.animate(
    [
      { transform: 'scaleY(1)', opacity: 1 },
      { transform: 'scaleY(0)', opacity: 1 },
    ],
    o,
  );
};

// Condensed black figures from wall to wall over a slim progress rail.
export default function Bold({ m }: IDrawProps) {
  const { t, accent } = m;
  const on = moves(m);
  const chars = Array.from(m.digits);
  const marks = chars.filter((c) => c === ':').length;
  const open = m.digits === '∞';
  const fs = open ? 190 : Math.min(172, Math.floor((W - marks * MARK) / ((chars.length - marks) * ADV)));
  const cap = Math.round(fs * CAP);
  const sq = Math.min(13, Math.round(fs * 0.08));
  const tick = m.digits.lastIndexOf(':');
  return (
    <div
      style={{
        position: 'absolute',
        left: 18,
        top: 0,
        width: W,
        height: 310,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
      }}
    >
      <Status m={m} style={{ justifyContent: 'flex-start', marginBottom: 18 }} />
      <div
        style={{
          display: 'flex',
          height: cap,
          fontFamily: DISPLAY,
          fontStretch: '62%',
          fontSize: fs,
          fontWeight: 900,
          lineHeight: `${cap}px`,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {chars.map((ch, i) => {
          const key = chars.length - i;
          if (ch !== ':') return <Swap key={key} v={ch} on={on} play={squeeze} style={{ height: cap }} />;
          return (
            <span
              key={key}
              className={i === tick ? 'afx-blink' : undefined}
              style={{
                width: MARK,
                height: cap,
                padding: `${Math.round(cap * 0.2)}px 0`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span style={{ width: sq, height: sq, background: accent }} />
              <span style={{ width: sq, height: sq, background: accent }} />
            </span>
          );
        })}
      </div>
      <div style={{ marginTop: 18, height: 8, background: t.track }}>
        <div className="af-tr" style={{ height: 8, width: m.indef ? '100%' : m.fracPct, background: accent }} />
      </div>
      <EndLine m={m} px={16} style={{ marginTop: 12, lineHeight: 1.2, fontVariantNumeric: 'tabular-nums' }} />
    </div>
  );
}
