import type { CSSProperties } from 'react';
import { crossFade, EASE_OUT, moves, parts, Status, Swap, type TPlay } from '../change';
import { D, EndLine, type IDrawProps, L, mono } from '../kit';

const FONT = 'var(--font-serif), Georgia, serif';
const X = 24;
const W = 312;
const SEC = 72;
// Instrument Serif italic: capitals and figures stand 0.72 em tall, and in a line box of 1 the baseline falls at 0.84.
const CAP = 0.72;
const BASE = 0.84;
const QUARTERS = ['25%', '50%', '75%'] as const;

const slide: TPlay = (now, old) => {
  const o = { duration: 700, easing: EASE_OUT };
  now.animate(
    [
      { transform: 'translateX(9%)', opacity: 0 },
      { transform: 'translateX(0)', opacity: 1 },
    ],
    o,
  );
  old.animate(
    [
      { transform: 'translateX(0)', opacity: 1 },
      { transform: 'translateX(-9%)', opacity: 0 },
    ],
    o,
  );
};

// A type specimen: giant italic minutes set between their cap line and a baseline that is the progress hairline, with
// the seconds as a superscript.
export default function Type({ m }: IDrawProps) {
  const { t, accent } = m;
  const on = moves(m);
  const { a, b } = parts(m);
  const n = a.replace(/\D/gu, '').length;
  // The figures are proportional, about 0.43 em on average and 0.46 at most; the colon takes 0.3.
  const fs = b ? Math.min(256, Math.floor(238 / (a.includes(':') ? n * 0.43 + 0.3 : n * 0.46))) : 230;
  const cap = Math.round(fs * CAP);
  // Label, figures, hairline and end line, centred together on the artboard.
  const capTop = Math.round((310 - (cap + 62)) / 2) + 30;
  const baseline = capTop + cap;
  const figure: CSSProperties = {
    position: 'absolute',
    fontFamily: FONT,
    fontStyle: 'italic',
    fontWeight: 400,
    lineHeight: 1,
    whiteSpace: 'nowrap',
  };
  const knob: CSSProperties = {
    position: 'absolute',
    top: -4,
    left: m.indef ? '100%' : m.fracPct,
    width: 10,
    height: 10,
    marginLeft: -5,
    borderRadius: '50%',
    background: accent,
  };
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: X,
          top: capTop - 30,
          width: W,
          height: 22,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Status m={m} />
        {!m.indef && (
          <span className={L} style={{ ...mono(12, '.08em', t.ink2), fontVariantNumeric: 'tabular-nums' }}>
            {m.pctLabel}
          </span>
        )}
      </div>
      <div
        className={D}
        style={{ position: 'absolute', left: X, top: capTop - 1, width: W, height: 1, background: t.line }}
      />
      <div
        style={{
          ...figure,
          left: X,
          top: Math.round(baseline - BASE * fs),
          display: 'flex',
          alignItems: 'flex-start',
          gap: 10,
          fontSize: fs,
        }}
      >
        <Swap v={a} on={on} play={slide} />
        {b && (
          <span
            style={{
              color: accent,
              fontSize: SEC,
              // Hangs the seconds from the same cap line as the minutes.
              marginTop: Math.round((BASE - CAP) * (fs - SEC)),
            }}
          >
            <Swap v={b} on={on} play={crossFade} />
          </span>
        )}
      </div>
      <div style={{ position: 'absolute', left: X, top: baseline + 1, width: W, height: 2, background: t.track }}>
        {QUARTERS.map((q) => (
          <span
            key={q}
            className={D}
            style={{ position: 'absolute', left: q, top: 2, width: 1, height: 5, background: t.ink2, opacity: 0.6 }}
          />
        ))}
        <div
          className="af-tr"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            height: 2,
            width: m.indef ? '100%' : m.fracPct,
            background: accent,
          }}
        />
        <span className="af-tr" style={knob} />
        <span className="afx-pulse-d" style={{ ...knob, opacity: m.haloOp }} />
      </div>
      <div style={{ position: 'absolute', left: X, top: baseline + 14, width: W, lineHeight: 1.2 }}>
        <EndLine m={m} px={15} style={{ fontVariantNumeric: 'tabular-nums' }} />
      </div>
    </>
  );
}
