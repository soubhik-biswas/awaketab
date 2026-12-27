import type { CSSProperties } from 'react';
import { BLACK, NAVY, WHITE } from '../art';
import { atRest, moves, Status, Swap, type TPlay } from '../change';
import { alpha, f1 } from '../geometry';
import { D, EndLine, type IDrawProps } from '../kit';

// Frosted tubes on a pale plinth by day, smoked glass on a dark plinth at night.
const ART = {
  light: {
    tube: '#F4F5F8',
    edge: '#C2C8D5',
    mesh: NAVY(0.09),
    cathode: NAVY(0.07),
    sheen: WHITE(0.95),
    rim: WHITE(0.7),
    shade: NAVY(0.08),
    socket: 'linear-gradient(90deg, #A7AEBC, #EEF0F5 32%, #C3C9D5 62%, #989FAF)',
    top: 'linear-gradient(180deg, #FFFFFF, #E4E7EE)',
    base: 'linear-gradient(180deg, #F3F4F8 0%, #DDE1E9 100%)',
    baseEdge: '#B8BECB',
    baseShadow: NAVY(0.16),
  },
  night: {
    tube: '#0A0D12',
    edge: '#2F3747',
    mesh: 'rgba(150,162,184,.14)',
    cathode: WHITE(0.07),
    sheen: WHITE(0.2),
    rim: WHITE(0.06),
    shade: BLACK(0.55),
    socket: 'linear-gradient(90deg, #171A22, #535C70 32%, #2A303D 62%, #0F1217)',
    top: 'linear-gradient(180deg, #11141B, #242A36)',
    base: 'linear-gradient(180deg, #1D222C 0%, #0D1016 100%)',
    baseEdge: '#07090D',
    baseShadow: BLACK(0.5),
  },
};
// The anode: a fine honeycomb in front of the cathodes, 9 × 5 per cell.
const mesh = (c: string): string =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='9' height='5'><path d='M3 0H6L7.5 2.5L6 5H3L1.5 2.5ZM7.5 2.5H9M0 2.5H1.5' stroke='${c}' stroke-width='.6' fill='none'/></svg>`,
  )}")`;
// The unlit cathodes stacked behind the lit one, each a little smaller for its depth.
const STACK = [
  ['0', 0.97],
  ['5', 0.94],
  ['8', 0.91],
] as const;

const ROW = 332;
const TALL = 172;
const SOCKET = 14;
const cover: CSSProperties = { position: 'absolute', inset: 0 };

type TLevel = 'full' | 'dim' | 'off';
const core = (c: string): string => `color-mix(in srgb, ${c} 50%, #FFFFFF)`;

// The neon light hugs the wire: a pale core, the lamp colour, then a halo that fills the glass.
const lit = (level: TLevel, night: boolean, c: string): CSSProperties => {
  if (level === 'off') return { color: c, textShadow: 'none' };
  if (level === 'dim') return { color: c, textShadow: `0 0 6px ${alpha(c, night ? 0x40 : 0x26)}` };
  return night
    ? {
        color: core(c),
        textShadow: `0 0 1px ${c}, 0 0 4px ${c}, 0 0 11px ${alpha(c, 0xa6)}, 0 0 24px ${alpha(c, 0x59)}`,
      }
    : { color: c, textShadow: `0 0 1px ${c}, 0 0 6px ${alpha(c, 0x59)}, 0 0 16px ${alpha(c, 0x33)}` };
};

// The gas lets go of one cathode slowly while it takes the next, so for a moment both are lit in the same glass.
const crossGlow: TPlay = (now, old) => {
  now.animate([{ opacity: 0 }, { opacity: 0.75, offset: 0.4 }, { opacity: 1 }], { duration: 560, easing: 'ease-out' });
  old.animate([{ opacity: 1 }, { opacity: 0.6, offset: 0.4 }, { opacity: 0 }], { duration: 820, easing: 'ease-out' });
};

interface ISlot {
  ch: string;
  x: number;
  w: number;
}

// Every character has its own tube, and the row of tubes shares the plinth's width whatever its length.
const layout = (text: string): { slots: ISlot[]; w: number; h: number; fs: number } => {
  if (text === '∞') return { slots: [{ ch: text, x: 114, w: 132 }], w: 132, h: 150, fs: 92 };
  const chars = Array.from(text);
  const colons = chars.filter((c) => c === ':').length;
  const n = chars.length - colons;
  const gap = 5;
  const w = Math.min(72, Math.floor((ROW - colons * 14 - (chars.length - 1) * gap) / n));
  let x = (360 - (n * w + colons * 14 + (chars.length - 1) * gap)) / 2;
  const slots = chars.map((ch) => {
    const slot = { ch, x, w: ch === ':' ? 14 : w };
    x += slot.w + gap;
    return slot;
  });
  return { slots, w, h: Math.min(TALL, Math.round(w * 2.5)), fs: Math.round(w * 1.46) };
};

// Tall glass tubes with stacked cathodes; their light fills the glass and pools on the polished plinth.
export default function Nixie({ m }: IDrawProps) {
  const { accent, night } = m;
  const a = night ? ART.night : ART.light;
  const rest = atRest(m);
  const { slots, w, h, fs } = layout(rest ? '∞' : m.digits);
  // Time's up leaves the cathodes cold; ready warms them a little.
  const level: TLevel = m.st === 'up' ? 'off' : m.st === 'idle' ? 'dim' : 'full';
  const full = level === 'full';
  const ink = lit(level, night, level === 'dim' ? m.t.ink2 : accent);
  // Short tubes stand a little higher, so the clock keeps its place on the artboard.
  const base = 210 - Math.round((TALL - h) / 3);
  const glassTop = base - SOCKET - h + 4;
  const on = moves(m);
  const tubes = slots.filter((s) => s.ch !== ':');
  const glyph: CSSProperties = {
    position: 'absolute',
    left: -14,
    right: -14,
    top: 0,
    height: h,
    lineHeight: `${Math.round(h * 1.06)}px`,
    textAlign: 'center',
    fontSize: fs,
    fontWeight: 200,
    // Real cathodes are narrow and tall.
    transform: rest ? undefined : 'scale(.84,1.14)',
  };
  const pools = tubes
    .map(
      (s) =>
        `radial-gradient(${f1(w * 0.62)}px 13px at ${f1(s.x + w / 2 - 10)}px 0, ${alpha(accent, night ? 0x80 : 0x4d)}, transparent)`,
    )
    .join(', ');
  return (
    <>
      {full && (
        <div
          className={D}
          style={{
            position: 'absolute',
            left: 0,
            top: glassTop - 16,
            width: 360,
            height: h + 30,
            background: `radial-gradient(50% 50% at 50% 52%, ${alpha(accent, night ? 0x21 : 0x14)}, transparent)`,
          }}
        />
      )}
      {slots.map((s, i) => {
        const key = slots.length - i;
        if (s.ch === ':')
          return (
            <div key={key} style={{ position: 'absolute', left: s.x, top: glassTop + h / 2 - 22, width: 14 }}>
              {[0, 1].map((n) => (
                <span
                  key={n}
                  style={{
                    position: 'relative',
                    display: 'block',
                    width: 14,
                    height: 14,
                    marginBottom: 20,
                    borderRadius: '50%',
                    background: `radial-gradient(circle at 35% 30%, ${a.sheen}, transparent 45%), ${a.tube}`,
                    border: `1px solid ${a.edge}`,
                  }}
                >
                  <span
                    className="afx-blink"
                    style={{
                      position: 'absolute',
                      left: 3,
                      top: 3,
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: full ? (night ? core(accent) : accent) : alpha(accent, 0x66),
                      boxShadow: full ? `0 0 4px ${accent}, 0 0 9px ${alpha(accent, 0x80)}` : 'none',
                    }}
                  />
                </span>
              ))}
            </div>
          );
        return (
          <div key={key} style={{ position: 'absolute', left: s.x, top: glassTop, width: s.w, height: h }}>
            <span
              className={D}
              style={{
                position: 'absolute',
                left: s.w / 2 - 4,
                top: -6,
                width: 8,
                height: 9,
                borderRadius: '4px 4px 2px 2px',
                background: `linear-gradient(90deg, ${a.sheen}, ${a.tube} 60%)`,
                border: `1px solid ${a.edge}`,
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: s.w,
                height: h,
                borderRadius: `${s.w / 2}px ${s.w / 2}px 9px 9px`,
                backgroundColor: a.tube,
                backgroundImage: full
                  ? `radial-gradient(62% 40% at 50% 52%, ${alpha(accent, night ? 0x40 : 0x24)}, transparent), linear-gradient(0deg, ${alpha(accent, night ? 0x2b : 0x17)}, transparent 24%)`
                  : undefined,
                border: `1px solid ${a.edge}`,
                boxShadow: `inset 3px 0 6px ${a.rim}, inset -6px 0 10px ${a.shade}`,
                overflow: 'hidden',
              }}
            >
              {!rest &&
                STACK.map(([g, k]) => (
                  <span
                    key={g}
                    className={D}
                    style={{
                      ...glyph,
                      color: a.cathode,
                      transform: `scale(${(0.84 * k).toFixed(3)},${(1.14 * k).toFixed(3)})`,
                    }}
                  >
                    {g}
                  </span>
                ))}
              <span className="afx-flick" data-delay={i * 1.3} style={{ position: 'absolute', inset: 0 }}>
                <span style={{ ...glyph, ...ink }}>
                  <Swap v={s.ch} on={on} play={crossGlow} style={{ display: 'block' }} />
                </span>
              </span>
              <span className={D} style={{ ...cover, backgroundImage: mesh(a.mesh), backgroundPosition: 'center' }} />
              <span
                className={D}
                style={{
                  ...cover,
                  backgroundImage: `radial-gradient(52% 12% at 42% 7%, ${a.sheen}, transparent 72%), linear-gradient(90deg, transparent 7%, ${a.sheen} 12%, ${a.rim} 18%, transparent 25%, transparent 82%, ${a.rim} 88%, transparent 93%)`,
                }}
              />
            </div>
            <span
              style={{
                position: 'absolute',
                left: -1,
                top: h - 4,
                width: s.w + 2,
                height: SOCKET,
                borderRadius: '3px 3px 1px 1px',
                background: a.socket,
                boxShadow: `inset 0 1px 0 ${WHITE(night ? 0.18 : 0.8)}`,
              }}
            />
          </div>
        );
      })}
      <div
        style={{
          position: 'absolute',
          left: 10,
          top: base,
          width: 340,
          height: 42,
          borderRadius: '5px 5px 10px 10px',
          overflow: 'hidden',
          background: a.base,
          boxShadow: `0 0 0 1px ${a.baseEdge}, 0 16px 26px ${a.baseShadow}`,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 340,
            height: 13,
            background: full ? `${pools}, ${a.top}` : a.top,
            borderBottom: `1px solid ${WHITE(night ? 0.14 : 0.9)}`,
          }}
        />
        <Status m={m} style={{ position: 'absolute', left: 0, top: 14, width: 340, height: 28 }} />
      </div>
      <div style={{ position: 'absolute', left: 0, top: base + 56, width: 360, textAlign: 'center' }}>
        <EndLine m={m} px={15} />
      </div>
    </>
  );
}
