import type { CSSProperties } from 'react';
import { onAccent } from '../art';
import { crossFade, moves, parts, pushUp, Swap } from '../change';
import { card, DISPLAY, type IDrawProps, L, lmin, PLATE } from '../kit';
import type { TFaceTheme } from '../model';

const INK = { light: '#0B1020', night: '#F4F5FA' };
const TRACK = { light: 'rgba(11,16,32,.15)', night: 'rgba(255,255,255,.15)' };
// Uncoated stock lit from the top left by day, a deep press black at night and true black in OLED.
const GROUND: Readonly<Record<TFaceTheme, string>> = {
  light:
    'radial-gradient(130% 95% at 0% 0%, #FCFAF5 0%, transparent 58%), linear-gradient(160deg, #F4F1EA 0%, #ECE8DE 100%)',
  dark: 'radial-gradient(130% 95% at 0% 0%, rgba(255,255,255,.05) 0%, transparent 58%), linear-gradient(160deg, #0E1220 0%, #090B14 100%)',
  oled: '#000000',
};
// On the 332 × 282 card every numeral stands on one baseline and fills the 306 px measure.
const X = 14;
const W = 306;
const BASE = 254;
const R = 76;
const DX = 246;
// Archivo Black at 112 %, tracked in: a figure nets 0.678 em, the colon 0.291 em, and both stand 0.69 em tall.
const ADV = 0.678;
const COLON = 0.291;
const CAP = 0.69;
const AIR = 4;

// Giant minutes overprint a disc of the state colour: outside it they are ink, inside it they switch to the paper's
// tone. The seconds are printed in the free half of the disc.
export default function Poster({ m }: IDrawProps) {
  const ink = m.night ? INK.night : INK.light;
  const on = moves(m);
  const { a, b } = parts(m);
  const n = a.replace(/\D/gu, '').length;
  const fs = b ? Math.min(225, Math.floor(W / (n * ADV + (a.includes(':') ? COLON : 0)))) : 200;
  const cap = Math.round(fs * CAP);
  const top = BASE - cap - AIR + Math.round(fs * 0.011);
  // The disc rides a little above the cap line, so its upper half always stays clear of the numerals.
  const dy = BASE - cap - 10 - R;
  const dx = DX - R;
  const figures: CSSProperties = {
    position: 'absolute',
    height: cap + AIR * 2,
    overflow: 'hidden',
    fontFamily: DISPLAY,
    fontStretch: '112%',
    fontSize: fs,
    fontWeight: 900,
    letterSpacing: '-0.06em',
    lineHeight: `${cap + AIR * 2}px`,
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
  };
  const text: CSSProperties = { fontFamily: DISPLAY, lineHeight: 1.2, textWrap: 'balance' };
  return (
    <div className={PLATE} style={card(m, { background: GROUND[m.theme], color: ink })}>
      <div style={{ ...figures, left: X, top }}>
        <Swap v={a} on={on} play={pushUp} />
      </div>
      <div
        style={{
          position: 'absolute',
          left: dx,
          top: dy,
          width: R * 2,
          height: R * 2,
          borderRadius: '50%',
          overflow: 'hidden',
          isolation: 'isolate',
          background: m.accent,
          color: onAccent(m.night),
        }}
      >
        <div style={{ ...figures, left: X - dx, top: top - dy }}>
          <Swap v={a} on={on} play={pushUp} />
        </div>
        {b && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 18,
              width: R * 2,
              textAlign: 'center',
              fontFamily: DISPLAY,
              fontStretch: '112%',
              fontSize: 44,
              fontWeight: 800,
              letterSpacing: '-0.04em',
              lineHeight: 1,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <Swap v={b} on={on} play={crossFade} />
          </div>
        )}
      </div>
      <div
        className={L}
        style={{
          position: 'absolute',
          left: 24,
          top: 20,
          width: b ? 142 : 200,
          display: 'flex',
          flexDirection: 'column',
          gap: 3,
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            className="afx-breath"
            style={{
              flex: 'none',
              width: 10,
              height: 10,
              background: m.hollow ? 'transparent' : m.accent,
              boxShadow: `inset 0 0 0 2px ${m.accent}`,
            }}
          />
          <span style={{ ...text, fontStretch: '112%', fontSize: lmin(14), fontWeight: 700 }}>{m.topWord}</span>
        </span>
        <span style={{ ...text, fontSize: lmin(13), fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>
          {m.endLine}
        </span>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 24,
          right: 24,
          bottom: 12,
          height: 4,
          background: m.night ? TRACK.night : TRACK.light,
        }}
      >
        <div className="af-tr" style={{ height: 4, width: m.indef ? '100%' : m.fracPct, background: m.accent }} />
      </div>
    </div>
  );
}
