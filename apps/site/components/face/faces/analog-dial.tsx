import type { CSSProperties } from 'react';
import { BLACK, NAVY, type TThemed, WHITE } from '../art';
import { CX, CY, f1, P } from '../geometry';
import { D, type IDrawProps } from '../kit';
import type { TFaceModel } from '../model';

interface IMetal {
  edge: string;
  lit: string;
  body: string;
  shade: string;
  drop: string;
}

// Polished steel lit from the top left: a bright edge, a lit and a shaded facet, and a soft drop below.
export const METAL: TThemed<IMetal> = {
  light: { edge: '#A9B0C2', lit: '#424A61', body: '#0B1020', shade: '#0B1020', drop: NAVY(0.22) },
  dark: { edge: '#FFFFFF', lit: '#F4F6FA', body: '#D6DCE6', shade: '#9CA6BA', drop: BLACK(0.6) },
  oled: { edge: '#FFFFFF', lit: '#F4F6FA', body: '#D6DCE6', shade: '#9CA6BA', drop: 'transparent' },
};

// Raised indices: a drop to the bottom right, a sliver of light on the top-left edge, then the polished body.
export function Applied({ m, d, w }: IDrawProps & { d: string; w: number }) {
  const k = METAL[m.theme];
  return (
    <>
      {m.theme !== 'oled' && <path d={d} transform="translate(0.7 1.1)" strokeWidth={w} style={{ stroke: k.drop }} />}
      <path d={d} transform="translate(-0.6 -0.6)" strokeWidth={w} style={{ stroke: k.edge }} />
      <path d={d} strokeWidth={w} style={{ stroke: k.body }} />
    </>
  );
}

// The domed crystal: a crescent of light inside the top-left rim and the glass edge shading the bottom right.
const CRYSTAL: TThemed<CSSProperties | null> = {
  light: {
    background: `radial-gradient(circle at 64% 72%, transparent 66%, ${WHITE(0.18)} 73%, transparent 80%)`,
    boxShadow: `inset -5px -7px 16px -9px ${NAVY(0.2)}`,
  },
  dark: {
    background: `radial-gradient(circle at 64% 72%, transparent 66%, ${WHITE(0.055)} 73%, transparent 80%), radial-gradient(ellipse 70% 48% at 30% 12%, ${WHITE(0.04)}, transparent 70%)`,
    boxShadow: `inset 3px 4px 9px -6px ${WHITE(0.2)}, inset -5px -7px 16px -9px ${BLACK(0.55)}`,
  },
  oled: null,
};

export function Crystal({ m, cx = CX, cy = CY, r = 140 }: IDrawProps & { cx?: number; cy?: number; r?: number }) {
  const s = CRYSTAL[m.theme];
  return s ? (
    <div
      className={D}
      style={{
        position: 'absolute',
        left: cx - r,
        top: cy - r,
        width: r * 2,
        height: r * 2,
        borderRadius: '50%',
        ...s,
      }}
    />
  ) : null;
}

// The state lamp on its own: filled while the screen is held, a hollow ring when it is not.
export function Lamp({ m, size = 8 }: IDrawProps & { size?: number }) {
  const dot: CSSProperties = { position: 'absolute', inset: 0, borderRadius: '50%' };
  return (
    <span style={{ position: 'relative', display: 'block', flex: 'none', width: size, height: size }}>
      <span className="afx-pulse" style={{ ...dot, background: m.accent, opacity: m.haloOp }} />
      <span
        style={{
          ...dot,
          background: m.hollow ? 'transparent' : m.accent,
          boxShadow: `inset 0 0 0 2px ${m.accent}`,
        }}
      />
    </span>
  );
}

// Long state words, and labels raised to the on-screen minimum, give up their tracking to stay inside a small plate.
export const snug = (m: TFaceModel): CSSProperties =>
  m.LMIN > 0 || m.topWord.length > 6 ? { letterSpacing: 0, lineHeight: 1.1 } : { lineHeight: 1.1 };

// The minutes left as degrees (one minute = 6°), at most a full turn; a session with no end has none.
export const minutesSpan = (m: TFaceModel): number =>
  m.indef ? 0 : Math.min(360, (m.st === 'idle' ? m.total : m.r) / 10);

// A ring sector drawn as two half arcs (a whole ring when it is a full turn), so a sector of nearly a full turn
// cannot lose its centre to rounding as a single arc between two almost equal points does.
export const band = (r1: number, r2: number, d0: number, span: number, cx = CX, cy = CY): string => {
  if (span <= 0.05) return '';
  if (span >= 359.9)
    return `M${cx - r2} ${cy}A${r2} ${r2} 0 1 1 ${cx + r2} ${cy}A${r2} ${r2} 0 1 1 ${cx - r2} ${cy}ZM${cx - r1} ${cy}A${r1} ${r1} 0 1 0 ${cx + r1} ${cy}A${r1} ${r1} 0 1 0 ${cx - r1} ${cy}Z`;
  const pt = (rr: number, deg: number): string => P(rr, deg, cx, cy).map(f1).join(' ');
  const d1 = d0 + span;
  const mid = d0 + span / 2;
  return `M${pt(r2, d0)}A${r2} ${r2} 0 0 1 ${pt(r2, mid)}A${r2} ${r2} 0 0 1 ${pt(r2, d1)}L${pt(r1, d1)}A${r1} ${r1} 0 0 0 ${pt(r1, mid)}A${r1} ${r1} 0 0 0 ${pt(r1, d0)}Z`;
};
