import type { CSSProperties } from 'react';
import { BLACK, NAVY, onAccent, type TThemed, WHITE } from '../art';
import { fitSize, pushUp, Reading, Status } from '../change';
import { f1 } from '../geometry';
import { D, EndLine, type IDrawProps, L, lmin, MONO, PLATE } from '../kit';

// The cell is 310 × 164 with an 8 px wall; the charge fills the well inside it edge to edge.
const CELL = { left: 16, top: 62, width: 310, height: 164 } as const;
const WALL = 8;
const WELL_W = CELL.width - 2 * WALL;
const WELL_H = CELL.height - 2 * WALL;

const CASE_BG: TThemed<string> = {
  light: 'linear-gradient(180deg, #FFFFFF 0%, #F1F2F8 50%, #DFE1EB 100%)',
  dark: 'linear-gradient(180deg, #2A3040 0%, #161A25 50%, #0E1119 100%)',
  oled: '#05060A',
};
const CASE_SHADOW: TThemed<string> = {
  light: `inset 0 1px 0 #FFFFFF, 0 0 0 1px #C9CBDA, 0 20px 36px -8px ${NAVY(0.2)}`,
  dark: `inset 0 1px 0 ${WHITE(0.18)}, 0 0 0 1px #2C3140, 0 24px 44px -6px ${BLACK(0.6)}`,
  oled: '0 0 0 1px #252D40',
};
const WELL_BG: TThemed<string> = { light: '#E4E6EF', dark: '#080A11', oled: '#000000' };
const WELL_SHADOW: TThemed<string> = {
  light: `inset 0 3px 8px ${NAVY(0.16)}`,
  dark: `inset 0 3px 10px ${BLACK(0.7)}`,
  oled: `inset 0 0 0 1px ${WHITE(0.05)}`,
};
const CAP_BG: TThemed<string> = {
  light: 'linear-gradient(180deg, #F4F5F9 0%, #C5C7D3 55%, #DDDEE7 100%)',
  dark: 'linear-gradient(180deg, #4A5168 0%, #262B3A 55%, #343A4D 100%)',
  oled: '#11141C',
};
const CAP_RING: TThemed<string> = { light: '#C9CBDA', dark: '#2C3140', oled: '#252D40' };
const TENTHS = Array.from({ length: 9 }, (_, i) => i + 1);

const mix = (c: string, pct: number, base: string): string => `color-mix(in srgb, ${c} ${pct}%, ${base})`;

// The whole face is one cell. The time is printed across it and changes ink where the charge reaches it.
export default function Battery({ m }: IDrawProps) {
  const { theme, night } = m;
  const q = m.indef ? 1 : m.ringFrac;
  const c = m.heat(q);
  const w = WELL_W * q;
  const fs = fitSize(m.digits, 104, 280);
  // A cell that is not holding the screen awake is hatched, so it reads without its colour.
  const hatch = m.hollow
    ? `repeating-linear-gradient(115deg, ${night ? BLACK(0.16) : WHITE(0.14)} 0 7px, transparent 7px 14px), `
    : '';
  const lit = `${hatch}linear-gradient(180deg, ${WHITE(night ? 0.3 : 0.14)} 0%, ${WHITE(0)} 34%, ${BLACK(0.14)} 100%), linear-gradient(90deg, ${mix(c, 80, '#000000')} 0%, ${c} 85%)`;
  const figures = (color: string, clip: string) => (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: WELL_W,
        height: WELL_H,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color,
        clipPath: clip,
        transition: 'clip-path .95s linear',
      }}
    >
      <Reading
        m={m}
        play={pushUp}
        clip
        mark="currentColor"
        style={{ fontSize: fs, fontWeight: 800, letterSpacing: '-0.055em' }}
      />
    </div>
  );
  const row: CSSProperties = {
    position: 'absolute',
    left: CELL.left + 6,
    width: CELL.width - 12,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  };
  return (
    <>
      <div style={{ ...row, top: 26, height: 24 }}>
        <Status m={m} style={{ lineHeight: 1.1, whiteSpace: 'nowrap' }} />
        {!m.indef && (
          <span className={L} style={{ fontFamily: MONO, fontSize: lmin(14), fontWeight: 500, color: m.heatT(q) }}>
            {m.pctLabel}
          </span>
        )}
      </div>
      <div
        style={{
          position: 'absolute',
          left: CELL.left + CELL.width + 5,
          top: CELL.top + CELL.height / 2 - 28,
          width: 13,
          height: 56,
          borderRadius: '3px 9px 9px 3px',
          background: CAP_BG[theme],
          boxShadow: `inset 0 1px 0 ${WHITE(night ? 0.18 : 0.9)}, 0 0 0 1px ${CAP_RING[theme]}`,
        }}
      />
      <div
        className={PLATE}
        style={{
          position: 'absolute',
          ...CELL,
          borderRadius: 40,
          background: CASE_BG[theme],
          boxShadow: CASE_SHADOW[theme],
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: WALL,
            top: WALL,
            width: WELL_W,
            height: WELL_H,
            borderRadius: 32,
            overflow: 'hidden',
            isolation: 'isolate',
            background: WELL_BG[theme],
            boxShadow: WELL_SHADOW[theme],
          }}
        >
          {figures(m.t.ink, `inset(0 0 0 ${f1(w)}px)`)}
          <div
            className="af-tr"
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: `${f1(w)}px`,
              height: WELL_H,
              overflow: 'hidden',
              background: lit,
            }}
          >
            {m.live && (
              <span
                className={`afx-sheen ${D}`}
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: 76,
                  height: WELL_H,
                  background: `linear-gradient(90deg, transparent, ${WHITE(0.22)}, transparent)`,
                }}
              />
            )}
            {q > 0 && q < 1 && (
              <span
                style={{
                  position: 'absolute',
                  right: 0,
                  top: 0,
                  width: 3,
                  height: WELL_H,
                  background: mix(c, 40, '#FFFFFF'),
                }}
              />
            )}
          </div>
          {TENTHS.map((i) => (
            <span
              key={i}
              className={D}
              style={{
                position: 'absolute',
                left: `${f1((WELL_W * i) / 10)}px`,
                bottom: 0,
                width: 1.5,
                height: i === 5 ? 14 : 8,
                background: i / 10 < q ? onAccent(night) : m.t.ink2,
                opacity: 0.45,
              }}
            />
          ))}
          {figures(onAccent(night), `inset(0 ${f1(WELL_W - w)}px 0 0)`)}
        </div>
      </div>
      <div style={{ ...row, top: 240 }}>
        <EndLine m={m} px={16} style={{ lineHeight: 1.2 }} />
      </div>
    </>
  );
}
