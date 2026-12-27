import { BLACK, CARD_SHADOW, NAVY, WHITE } from '../art';
import { crossFade, EASE_OUT, fitSize, moves, Reading, Status } from '../change';
import { alpha } from '../geometry';
import { card, D, EndLine, type IDrawProps, lmin, PLATE } from '../kit';
import type { TFaceModel } from '../model';

const GRID = [
  'ABOUTKUNDERZ',
  'TWENTYTHIRTY',
  'FORTYMFIFTYP',
  'FIFTEENFIVEW',
  'THREEFOURTEN',
  'ONETWOHOURSV',
  'MINUTESZLEFT',
];
// Each word's row, first column and length in the grid.
const AT: Readonly<Record<string, readonly [number, number, number]>> = {
  ABOUT: [0, 0, 5],
  UNDER: [0, 6, 5],
  TWENTY: [1, 0, 6],
  THIRTY: [1, 6, 6],
  FORTY: [2, 0, 5],
  FIFTY: [2, 6, 5],
  FIFTEEN: [3, 0, 7],
  FIVE: [3, 7, 4],
  THREE: [4, 0, 5],
  FOUR: [4, 5, 4],
  TEN: [4, 9, 3],
  ONE: [5, 0, 3],
  TWO: [5, 3, 3],
  HOUR: [5, 6, 4],
  HOURS: [5, 6, 5],
  MINUTE: [6, 0, 6],
  MINUTES: [6, 0, 7],
  LEFT: [6, 8, 4],
};
const NUMW: Readonly<Record<number, string>> = {
  1: 'ONE',
  2: 'TWO',
  3: 'THREE',
  4: 'FOUR',
  5: 'FIVE',
  10: 'TEN',
  15: 'FIFTEEN',
  20: 'TWENTY',
  30: 'THIRTY',
  40: 'FORTY',
  50: 'FIFTY',
};
// A lit-through letter plate: graphite at night, frosted porcelain by day, flat black in OLED.
const GROUND = {
  light:
    'radial-gradient(120% 80% at 18% 0%, #FFFFFF, transparent 58%), linear-gradient(168deg, #FBFBFD 0%, #F1F1F7 62%, #E9E9F2 100%)',
  dark: `radial-gradient(120% 75% at 18% 0%, ${WHITE(0.07)}, transparent 55%), linear-gradient(168deg, #151B2E 0%, #0D1019 58%, #08090D 100%)`,
  oled: '#000000',
};
const SHADE = {
  light: `${CARD_SHADOW.light}, inset 0 -18px 36px ${NAVY(0.045)}`,
  dark: `${CARD_SHADOW.dark}, inset 0 -24px 48px ${BLACK(0.4)}`,
  oled: CARD_SHADOW.oled,
};
// Unlit letters read as etched into the plate: a light lip below them by day, a dark one at night.
const OFF = {
  light: { color: NAVY(0.15), textShadow: `0 1px 0 ${WHITE(0.9)}` },
  dark: { color: 'rgba(238,242,250,.13)', textShadow: `0 -1px 0 ${BLACK(0.55)}` },
  oled: { color: 'rgba(238,242,250,.12)', textShadow: undefined },
};
const COLS = 12;
const CELL_W = 25;
const CELL_H = 27;
// The 12 × 7 grid on the 332 × 282 plate, with the exact time under it on the same 300 px measure.
const X0 = 16;
const GRID_TOP = 18;
const FOOT = GRID_TOP + 7 * CELL_H + 8;

// The words the grid lights for the time left: "about forty minutes left", "under one minute left". With no end it
// lights the time awake without "left", and nothing before the start.
export function gridWords(m: TFaceModel): string[] {
  const mm = m.shownSec / 60;
  const wl: string[] = [];
  if (m.st === 'up' || (m.indef && m.st === 'idle')) return wl;
  const hr = Math.max(1, Math.round(mm / 60));
  // The grid spells one to five and ten: six to nine hours read "under ten", past ten just "hours".
  if (mm >= 57.5 && hr > 10) wl.push('HOURS');
  else if (mm >= 57.5 && hr > 5 && mm < 570) wl.push('UNDER', 'TEN', 'HOURS');
  else if (mm >= 57.5) {
    const n = hr > 5 ? 10 : hr;
    if (Math.abs(mm - n * 60) > 0.5) wl.push('ABOUT');
    wl.push(NUMW[n] ?? 'TEN', n > 1 ? 'HOURS' : 'HOUR');
  } else if (mm < 1) wl.push('UNDER', 'ONE', 'MINUTE');
  else if (mm < 4.5) {
    const n = Math.round(mm);
    if (Math.abs(mm - n) > 0.01) wl.push('ABOUT');
    wl.push(NUMW[n] ?? '', n > 1 ? 'MINUTES' : 'MINUTE');
  } else {
    const r5 = Math.round(mm / 5) * 5;
    if (Math.abs(mm - r5) > 0.01) wl.push('ABOUT');
    const w = NUMW[r5];
    if (w) wl.push(w);
    else wl.push(NUMW[Math.floor(r5 / 10) * 10] ?? '', 'FIVE');
    wl.push('MINUTES');
  }
  if (!m.indef) wl.push('LEFT');
  return wl;
}

// Letters cut through a plate with a lamp behind the ones that say the time left; the light spills onto the plate.
export default function WordGrid({ m }: IDrawProps) {
  const { t } = m;
  const words = gridWords(m).flatMap((w) => {
    const at = AT[w];
    if (!at) return [];
    // The number carries the state colour and the words around it are plain ink, so it reads first.
    const lead = Object.values(NUMW).includes(w);
    return [{ w, row: at[0], col: at[1], len: at[2], lead, c: lead ? m.mc1 : t.ink }];
  });
  const lit = new Map<number, string>();
  for (const { row, col, len, c } of words) for (let j = 0; j < len; j++) lit.set(row * COLS + col + j, c);
  const off = OFF[m.theme];
  const on = moves(m);
  return (
    <div
      className={PLATE}
      style={card(m, { background: GROUND[m.theme], boxShadow: SHADE[m.theme], borderRadius: 40 })}
    >
      {words.map(({ w, row, col, len, lead, c }) => (
        <div
          key={w}
          className={lead && m.live ? 'afx-breath' : undefined}
          style={{
            position: 'absolute',
            left: X0 + col * CELL_W - 26,
            top: GRID_TOP + row * CELL_H - 22,
            width: len * CELL_W + 52,
            height: CELL_H + 44,
            background: `radial-gradient(closest-side, ${alpha(c, m.night ? (lead ? 0x52 : 0x24) : lead ? 0x33 : 0x12)}, transparent)`,
          }}
        />
      ))}
      <div
        style={{
          position: 'absolute',
          left: X0,
          top: GRID_TOP,
          width: COLS * CELL_W,
          display: 'grid',
          gridTemplateColumns: `repeat(${COLS}, ${CELL_W}px)`,
          gridAutoRows: CELL_H,
        }}
      >
        {GRID.flatMap((letters, ri) =>
          Array.from(letters, (ch, ci) => {
            const c = lit.get(ri * COLS + ci);
            return (
              <span
                key={ri * COLS + ci}
                className={c ? undefined : D}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: lmin(20),
                  fontWeight: 700,
                  lineHeight: 1,
                  // A new word lights letter by letter, from its left.
                  transition: on ? `color .9s ${EASE_OUT} ${ci * 45}ms` : undefined,
                  ...(c ? { color: c, textShadow: m.night ? `0 0 12px ${alpha(c, 0x8c)}` : undefined } : off),
                }}
              >
                {ch}
              </span>
            );
          }),
        )}
      </div>
      <div
        style={{
          position: 'absolute',
          left: X0 + 4,
          top: FOOT,
          width: COLS * CELL_W - 8,
          height: 282 - FOOT - 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
        }}
      >
        <Reading
          m={m}
          play={crossFade}
          style={{
            flex: 'none',
            fontSize: fitSize(m.digits, 46, 138),
            fontWeight: 600,
            letterSpacing: '-0.045em',
          }}
        />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3, textAlign: 'right' }}>
          <Status m={m} style={{ lineHeight: 1.1, whiteSpace: 'nowrap' }} />
          <EndLine m={m} px={14} style={{ lineHeight: 1.1, textWrap: 'balance' }} />
        </div>
      </div>
    </div>
  );
}
