import type { CSSProperties } from 'react';
import { EASE_OUT, moves, parts, Status, Swap, type TPlay } from '../change';
import { DISPLAY, EndLine, type IDrawProps } from '../kit';

const W = 304;
// Archivo at its widest, tracked in: a black figure nets 0.765 em, the colon 0.32 em, and both stand 0.69 em tall.
const ADV = 0.765;
const COLON = 0.32;
const CAP = 0.69;
const SEC = 74;
// The sheets of the pile from the figures up: each shows only its top edge, thinner the further back it lies.
const SHEETS = [7, 6.5, 6, 5.5, 5, 4.5, 4, 3.5] as const;
const GAP = 2.5;
const PILE = 62;

// Every sheet is pushed up a moment after the one in front of it, so a new minute climbs through the pile.
const climb: TPlay = (now, old, i) => {
  const o: KeyframeAnimationOptions = { duration: 560, delay: i * 55, easing: EASE_OUT, fill: 'backwards' };
  now.animate([{ transform: 'translateY(104%)' }, { transform: 'translateY(0)' }], o);
  old.animate(
    [
      { transform: 'translateY(0)', opacity: 1 },
      { transform: 'translateY(-104%)', opacity: 1 },
    ],
    o,
  );
};

// Minutes over seconds. The minutes stand in front of a pile of their own copies, and the pile is the session: one
// sheet goes with each eighth of the time.
export default function Stack({ m }: IDrawProps) {
  const { t, accent } = m;
  const on = moves(m);
  const { a, b } = parts(m);
  const n = a.replace(/\D/gu, '').length;
  const fs = b ? Math.min(174, Math.floor(W / (n * ADV + (a.includes(':') ? COLON : 0)))) : 210;
  const cap = Math.round(fs * CAP);
  const secCap = Math.round(SEC * CAP);
  // Hours make the figures shorter; the pile takes up part of the room they leave.
  const k = Math.min(1.5, (PILE + 120 - cap) / PILE);
  const lit = m.indef ? SHEETS.length : Math.ceil(m.ringFrac * SHEETS.length);
  const line = (size: number, height: number, weight: number): CSSProperties => ({
    // A little air above and below, so round figures keep their overshoot inside the window.
    padding: '3px 0',
    marginTop: -3,
    marginBottom: -3,
    height: height + 6,
    overflow: 'hidden',
    fontSize: size,
    fontWeight: weight,
    letterSpacing: '-0.05em',
    lineHeight: `${height}px`,
  });
  return (
    <div
      style={{
        position: 'absolute',
        left: 28,
        top: 0,
        width: W,
        height: 310,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        fontVariantNumeric: 'tabular-nums',
        whiteSpace: 'nowrap',
      }}
    >
      <Status m={m} style={{ justifyContent: 'flex-start', marginBottom: 12 }} />
      {b && !m.thumb && (
        <div style={{ display: 'flex', flexDirection: 'column-reverse', fontFamily: DISPLAY, fontStretch: '125%' }}>
          {SHEETS.map((h, i) => (
            <div
              key={i}
              style={{
                height: Math.round(h * k * 10) / 10,
                marginBottom: GAP,
                paddingTop: 2,
                overflow: 'hidden',
                fontSize: fs,
                fontWeight: 900,
                letterSpacing: '-0.05em',
                lineHeight: `${cap}px`,
                color: i < lit ? accent : t.track,
                opacity: i < lit ? 1 - i * 0.075 : 1,
              }}
            >
              <Swap v={a} on={on} play={climb} i={i + 1} />
            </div>
          ))}
        </div>
      )}
      <div style={{ ...line(fs, cap, 900), marginTop: -1, fontFamily: DISPLAY, fontStretch: '125%' }}>
        <Swap v={a} on={on} play={climb} />
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, marginTop: 13 }}>
        {b && (
          <div
            style={{
              ...line(SEC, secCap, 300),
              flex: 'none',
              fontFamily: DISPLAY,
              fontStretch: '125%',
              color: accent,
            }}
          >
            <Swap v={b} on={on} play={climb} />
          </div>
        )}
        <EndLine
          m={m}
          px={15}
          style={{ lineHeight: 1.2, textAlign: b ? 'right' : 'left', textWrap: 'balance', whiteSpace: 'normal' }}
        />
      </div>
    </div>
  );
}
