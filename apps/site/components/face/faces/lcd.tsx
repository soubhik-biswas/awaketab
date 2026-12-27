import { BLACK, NAVY, WHITE } from '../art';
import { atRest, moves, parts } from '../change';
import { alpha, f1 } from '../geometry';
import { D, DISPLAY, EndLine, type IDrawProps, Kicker, L, mono, PLATE } from '../kit';
import type { TFaceTheme } from '../model';

// The moulded housing stays dark in every theme, like the real object, lit from the top left.
const BEZEL: Readonly<Record<TFaceTheme, string>> = {
  light: 'linear-gradient(180deg, #2A3550, #1C1F29)',
  dark: 'linear-gradient(180deg, #1C2438, #0C1120)',
  oled: 'linear-gradient(180deg, #121826, #05070C)',
};
const DROP: Readonly<Record<TFaceTheme, string>> = {
  light: `0 22px 44px ${NAVY(0.2)}, 0 3px 6px ${NAVY(0.12)}, 0 0 0 1px #161B28`,
  dark: `0 28px 60px ${BLACK(0.55)}, 0 0 0 1px #262A35`,
  oled: '0 0 0 1px #1A2236',
};
const MOULD = `inset 0 1px 0 ${WHITE(0.14)}, inset 1px 0 0 ${WHITE(0.05)}, inset 0 -2px 0 ${BLACK(0.4)}, inset -1px 0 0 ${BLACK(0.25)}`;
const NB = 20;

// One seven-segment cell: 46 × 80 with 9-wide bars, drawn once and scaled to the reading's length.
const W = 46;
const H = 80;
const T = 9;
const GAP = 10;
const COLON = 12;
const SLANT = Math.tan((7 * Math.PI) / 180);
// The seconds stand on the minutes' baseline at this share of their height.
const SMALL = 0.54;
// The widest row the screen takes, leaving its margins and the slant clear, and the tallest cell.
const ROW_MAX = 272;
const K_MAX = 1.38;
const ROW_MID = 105;

const bar = (x0: number, x1: number, y: number): string =>
  `M${f1(x0)} ${f1(y)}L${f1(x0 + T / 2)} ${f1(y - T / 2)}H${f1(x1 - T / 2)}L${f1(x1)} ${f1(y)}L${f1(x1 - T / 2)} ${f1(y + T / 2)}H${f1(x0 + T / 2)}Z`;
const post = (x: number, y0: number, y1: number): string =>
  `M${f1(x)} ${f1(y0)}L${f1(x + T / 2)} ${f1(y0 + T / 2)}V${f1(y1 - T / 2)}L${f1(x)} ${f1(y1)}L${f1(x - T / 2)} ${f1(y1 - T / 2)}V${f1(y0 + T / 2)}Z`;
const NICK = 1.2;
const SEG = {
  a: bar(T / 2 + NICK, W - T / 2 - NICK, T / 2),
  b: post(W - T / 2, T / 2 + NICK, H / 2 - NICK),
  c: post(W - T / 2, H / 2 + NICK, H - T / 2 - NICK),
  d: bar(T / 2 + NICK, W - T / 2 - NICK, H - T / 2),
  e: post(T / 2, H / 2 + NICK, H - T / 2 - NICK),
  f: post(T / 2, T / 2 + NICK, H / 2 - NICK),
  g: bar(T / 2 + NICK, W - T / 2 - NICK, H / 2),
} as const;
type TSeg = keyof typeof SEG;
const LIT: Readonly<Record<string, string>> = {
  '0': 'abcdef',
  '1': 'bc',
  '2': 'abged',
  '3': 'abgcd',
  '4': 'fgbc',
  '5': 'afgcd',
  '6': 'afgedc',
  '7': 'abc',
  '8': 'abcdefg',
  '9': 'abfgcd',
  '-': 'g',
};
const NAMES: readonly TSeg[] = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
const ALL = NAMES.map((s) => SEG[s]).join('');
const DOTS = [H * 0.32, H * 0.68].map((y) => `M${f1(COLON / 2 - T / 2)} ${f1(y - T / 2)}h${T}v${T}h${-T}Z`).join('');

interface ICell {
  ch: string;
  x: number;
  k: number;
}

// Tall minutes, the colon, then small seconds, in cell units from the left.
const layout = (a: string, b: string): { cells: ICell[]; row: number } => {
  const cells: ICell[] = [];
  let x = 0;
  const put = (ch: string, k: number) => {
    cells.push({ ch, x, k });
    x += ((ch === ':' ? COLON : W) + GAP) * k;
  };
  for (const ch of a) put(ch, 1);
  put(':', 1);
  for (const ch of b) put(ch, SMALL);
  return { cells, row: x - GAP * SMALL };
};

// A desk clock's liquid crystal: tall minutes, small seconds, and segments that darken quickly and let go slowly.
export default function Lcd({ m }: IDrawProps) {
  const { accent, night } = m;
  const on = moves(m);
  // A session still running keeps its last bar lit until the end; one with no end has nothing to use up.
  const onB = m.st === 'up' ? 0 : m.indef ? NB : m.frac > 0 ? Math.max(1, Math.round(m.frac * NB)) : 0;
  // No end has no reading to count down from before it starts: the screen shows dashes.
  const { a, b } = atRest(m) ? { a: '--', b: '--' } : parts(m);
  const { cells, row } = layout(a, b);
  const k = Math.min(K_MAX, ROW_MAX / (row + H * SLANT));
  const x0 = 154 - (k * row) / 2 + (k * H * SLANT) / 2;
  const y0 = ROW_MID - (k * H) / 2;
  const ghost = alpha(accent, night ? 0x14 : 0x17);
  const cellLit = night ? `0 0 3px ${alpha(accent, 0x59)}` : `1px 1.5px 0.5px ${NAVY(0.16)}`;
  const screen = night
    ? `radial-gradient(90% 75% at 50% 42%, ${alpha(accent, 0x21)}, transparent 72%), radial-gradient(130% 110% at 50% 45%, transparent 55%, ${BLACK(0.4)}), ${m.t.lcdS}`
    : `linear-gradient(180deg, ${NAVY(0.07)}, transparent 24%), radial-gradient(130% 110% at 50% 45%, transparent 60%, ${NAVY(0.06)}), ${m.t.lcdS}`;
  // Backlit at night, a lit segment glows tight to itself; on the reflective day screen it is ink on the front glass,
  // casting its shadow down and right onto the backing.
  const ink = (d: string) => (
    <>
      {night ? (
        <path d={d} fill="none" strokeWidth={5} strokeLinejoin="round" style={{ stroke: alpha(accent, 0x38) }} />
      ) : (
        <path d={d} transform="translate(2.2 2.8)" style={{ fill: NAVY(0.15) }} />
      )}
      <path d={d} style={{ fill: accent }} />
    </>
  );
  return (
    <div
      className={PLATE}
      style={{
        position: 'absolute',
        left: 12,
        top: 22,
        width: 336,
        height: 264,
        borderRadius: 34,
        background: `radial-gradient(120% 70% at 18% 0%, ${WHITE(0.09)}, transparent 55%), ${BEZEL[m.theme]}`,
        boxShadow: `${DROP[m.theme]}, ${MOULD}`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 14,
          top: 14,
          width: 308,
          height: 214,
          borderRadius: 22,
          background: screen,
          boxShadow: `inset 0 2px 10px ${night ? BLACK(0.55) : NAVY(0.3)}, inset 0 0 0 1px ${BLACK(0.5)}, 0 1px 0 ${WHITE(0.08)}`,
          overflow: 'hidden',
        }}
      >
        <svg
          style={{ position: 'absolute', left: 0, top: 0 }}
          width={308}
          height={214}
          viewBox="0 0 308 214"
          aria-hidden="true"
        >
          <g transform={`translate(${f1(x0)} ${f1(y0)}) scale(${k.toFixed(3)}) skewX(-7)`}>
            {cells.map((c, i) => {
              const lit = LIT[c.ch] ?? '';
              return (
                <g
                  key={cells.length - i}
                  transform={`translate(${f1(c.x)} ${f1(H * (1 - c.k))}) scale(${String(c.k)})`}
                >
                  <path d={c.ch === ':' ? DOTS : ALL} style={{ fill: ghost }} />
                  {c.ch === ':' ? (
                    <g className="afx-blink">{ink(DOTS)}</g>
                  ) : (
                    NAMES.map((s) => {
                      const up = lit.includes(s);
                      return (
                        <g
                          key={s}
                          style={{
                            opacity: up ? 1 : 0,
                            transition: on ? `opacity ${up ? '.18s' : '.65s'} ease-out` : undefined,
                          }}
                        >
                          {ink(SEG[s])}
                        </g>
                      );
                    })
                  )}
                </g>
              );
            })}
          </g>
        </svg>
        <div style={{ position: 'absolute', left: 18, right: 18, bottom: 39, display: 'flex', gap: 3 }}>
          {Array.from({ length: NB }, (_, i) => (
            <span
              key={i}
              style={{
                display: 'block',
                flex: 1,
                height: 7,
                borderRadius: 1,
                background: i < onB ? accent : alpha(accent, night ? 0x1c : 0x1f),
                boxShadow: i < onB ? cellLit : undefined,
              }}
            />
          ))}
        </div>
        <span
          className={D}
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 22,
            background: `linear-gradient(156deg, ${WHITE(night ? 0.08 : 0.4)} 0%, ${WHITE(night ? 0.025 : 0.12)} 31%, transparent 31.4%)`,
            boxShadow: `inset 0 1px 0 ${WHITE(night ? 0.06 : 0.4)}`,
          }}
        />
        <div
          className={L}
          style={{
            position: 'absolute',
            left: 16,
            right: 18,
            top: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            whiteSpace: 'nowrap',
          }}
        >
          <Kicker
            m={m}
            color={m.hollow ? accent : m.t.lcdS}
            style={{
              padding: '2px 8px',
              borderRadius: 5,
              fontWeight: 600,
              background: m.hollow ? 'transparent' : accent,
              boxShadow: `inset 0 0 0 1.5px ${accent}`,
            }}
          />
          {m.topWord.length < 14 && <span style={mono(13, '.06em', accent)}>{m.nowShort}</span>}
        </div>
        <div
          className={L}
          style={{
            position: 'absolute',
            left: 18,
            right: 18,
            bottom: 12,
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            whiteSpace: 'nowrap',
          }}
        >
          <EndLine m={m} px={14} style={{ color: accent, fontWeight: 500 }} />
          {!m.indef && <span style={mono(13, '.06em', accent)}>{m.pctLabel}</span>}
        </div>
      </div>
      <span
        className={`${L} ${D}`}
        style={{
          position: 'absolute',
          left: 0,
          top: 240,
          width: 336,
          textAlign: 'center',
          fontFamily: DISPLAY,
          fontStretch: '125%',
          fontSize: 9,
          fontWeight: 600,
          lineHeight: '12px',
          letterSpacing: '.34em',
          textIndent: '.34em',
          color: WHITE(0.5),
        }}
      >
        AWAKETAB
      </span>
    </div>
  );
}
