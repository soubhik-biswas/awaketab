import type { CSSProperties } from 'react';
import { BLACK, NAVY, themed, type TThemed, WHITE } from '../art';
import { moves, parts, Swap, type TPlay } from '../change';
import { SERIF } from '../fonts';
import { card, D, type IDrawProps, L, lmin, MONO, PLATE } from '../kit';

const PAPER = '#E8E6DF';
const INK = '#1E1E1C';

// The reader's soft-touch case: warm grey by day, graphite at night, black in OLED; lit from the top left.
const BEZEL: TThemed<CSSProperties> = {
  light: {
    background: 'linear-gradient(150deg, #ECE9E1 0%, #DDDAD1 55%, #D2CEC4 100%)',
    boxShadow: `0 22px 44px ${NAVY(0.12)}, 0 0 0 1px #CBC7BC, inset 1px 1px 0 ${WHITE(0.7)}, inset -1px -1px 0 ${BLACK(0.06)}`,
  },
  dark: {
    background: 'linear-gradient(150deg, #26262B 0%, #1C1C21 55%, #151519 100%)',
    boxShadow: `0 28px 60px ${BLACK(0.55)}, 0 0 0 1px #2A2A31, inset 1px 1px 0 ${WHITE(0.07)}, inset -1px -1px 0 ${BLACK(0.4)}`,
  },
  oled: { background: '#060606', boxShadow: `0 0 0 1px #1A2236, inset 1px 1px 0 ${WHITE(0.05)}` },
};
// The screen sits below the case: shaded under its top-left lip, caught by the light on its lower-right edge, with
// the front light spreading from the top. It lies over the page, so the night filter never flips its light.
const GLASS: TThemed<CSSProperties> = {
  light: {
    background: `radial-gradient(140% 110% at 0% 0%, ${WHITE(0.22)}, ${WHITE(0)} 55%)`,
    boxShadow: `inset 1px 1.5px 2.5px ${BLACK(0.16)}, inset 0 0 0 1px ${BLACK(0.07)}, 0.5px 0.5px 0 ${WHITE(0.6)}`,
  },
  dark: {
    background: `radial-gradient(140% 110% at 0% 0%, ${WHITE(0.035)}, ${WHITE(0)} 55%)`,
    boxShadow: `inset 1px 1.5px 3px ${BLACK(0.55)}, inset 0 0 0 1px ${BLACK(0.45)}, 0.5px 0.5px 0 ${WHITE(0.05)}`,
  },
  oled: { boxShadow: `inset 0 0 0 1px ${WHITE(0.04)}` },
};
// Night paper: dark and OLED invert the page and turn its hues back, OLED almost to black.
const NIGHT_FILTER: TThemed<string | undefined> = {
  light: undefined,
  dark: 'invert(.93) hue-rotate(180deg) contrast(.95)',
  oled: 'invert(.98) hue-rotate(180deg)',
};
const LOGO: TThemed<CSSProperties> = {
  light: { background: BLACK(0.12), boxShadow: `0 1px 0 ${WHITE(0.6)}` },
  dark: { background: BLACK(0.5), boxShadow: `0 1px 0 ${WHITE(0.05)}` },
  oled: { background: WHITE(0.05) },
};

// The screen inside the case, and the page laid out on it.
const SX = 12;
const SW = 308;
const SH = 258;
const PAD = 18;
const MID = 118;
// Plex Serif Light: a figure nets 0.58 em with its tracking, the colon 0.25 em, and both stand 0.7 em tall.
const ADV = 0.58;
const COLON = 0.25;
const CAP = 0.7;
const BASE = 0.875;
const SEC = 56;

// One-bit tones: the panel has only ink and paper, so grey is a pattern of the two, half or a quarter ink.
const tone = (half: boolean): CSSProperties => ({
  backgroundImage: `${half ? 'repeating-conic-gradient' : 'conic-gradient'}(${INK} 0 25%, transparent 0 ${half ? 50 : 100}%)`,
  backgroundSize: '4px 4px',
});

// A partial refresh: the new figure comes up through the panel's few grey levels and the old one leaves a trace, which
// stays until the next change.
const refresh: TPlay = (now, old) => {
  const o: KeyframeAnimationOptions = { duration: 520, easing: 'steps(4, end)', fill: 'forwards' };
  now.animate([{ opacity: 0 }, { opacity: 1 }], o);
  old.animate([{ opacity: 1 }, { opacity: 0.09 }], o);
};

// A reader's page: large serif minutes with italic seconds, traces of the last refresh and a dithered progress band.
// Dark themes turn it into night paper.
export default function Eink({ m }: IDrawProps) {
  const on = moves(m);
  const { a, b } = parts(m);
  const n = a.replace(/\D/gu, '').length;
  const fs = b ? Math.min(168, Math.floor(198 / (n * ADV + (a.includes(':') ? COLON : 0)))) : 170;
  const baseline = Math.round(MID + (CAP * fs) / 2);
  const screen: CSSProperties = { position: 'absolute', left: SX, top: SX, width: SW, height: SH, borderRadius: 14 };
  const filter = themed(m.theme, NIGHT_FILTER);
  const figures: CSSProperties = {
    position: 'absolute',
    top: Math.round(baseline - BASE * fs),
    left: PAD - Math.round(fs * 0.05),
    display: 'flex',
    alignItems: 'baseline',
    gap: 10,
    whiteSpace: 'nowrap',
    fontFamily: SERIF,
    fontSize: fs,
    fontWeight: 300,
    letterSpacing: '-0.02em',
    lineHeight: 1,
    fontVariantNumeric: 'tabular-nums lining-nums',
  };
  return (
    <div className={PLATE} style={card(m, { borderRadius: 26, ...themed(m.theme, BEZEL) })}>
      <div
        style={{
          ...screen,
          ...(filter ? { filter } : null),
          backgroundColor: PAPER,
          // Paper fibre: two fine grains at different pitches, so no regular pattern shows.
          backgroundImage:
            'radial-gradient(rgba(0,0,0,.035) 1px, transparent 1.2px), radial-gradient(rgba(0,0,0,.025) .8px, transparent 1px)',
          backgroundSize: '4px 4px, 7px 7px',
          backgroundPosition: '0 0, 2px 3px',
          color: INK,
        }}
      >
        <div
          className={L}
          style={{
            position: 'absolute',
            left: 18,
            right: 18,
            top: 14,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingBottom: 8,
            borderBottom: `1px solid ${INK}`,
            fontFamily: MONO,
            fontSize: lmin(12),
            letterSpacing: '.06em',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <span>AwakeTab</span>
          <span>{m.nowShort}</span>
        </div>
        <div style={figures}>
          <Swap v={a} on={on} play={refresh} />
          {b && <Swap v={b} on={on} play={refresh} style={{ fontSize: SEC, fontStyle: 'italic', letterSpacing: 0 }} />}
        </div>
        <div style={{ position: 'absolute', left: PAD, right: PAD, bottom: 18 }}>
          <div
            className={L}
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: 8,
              marginBottom: 10,
              fontFamily: SERIF,
              fontStyle: 'italic',
              fontWeight: 400,
              fontSize: lmin(15),
              lineHeight: 1.15,
            }}
          >
            <span
              style={{
                flex: 'none',
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: m.hollow ? 'transparent' : INK,
                boxShadow: `inset 0 0 0 1.5px ${INK}`,
              }}
            />
            <span
              style={{ flex: 1 }}
            >{`${m.topWord} · ${m.LMIN > 0 ? (m.endLine.split(' · ').at(-1) ?? '') : m.endLine}`}</span>
            {!m.indef && <span style={{ flex: 'none', fontVariantNumeric: 'tabular-nums' }}>{m.pctLabel}</span>}
          </div>
          <div style={{ position: 'relative', height: 14, border: `1px solid ${INK}`, ...tone(m.indef) }}>
            {!m.indef && (
              <div style={{ position: 'absolute', left: 0, top: 0, height: 12, width: m.fracPct, background: INK }} />
            )}
          </div>
        </div>
      </div>
      <div style={{ ...screen, pointerEvents: 'none', ...themed(m.theme, GLASS) }} />
      <span
        className={D}
        style={{
          position: 'absolute',
          left: 154,
          top: 275,
          width: 24,
          height: 2,
          borderRadius: 1,
          ...themed(m.theme, LOGO),
        }}
      />
    </div>
  );
}
