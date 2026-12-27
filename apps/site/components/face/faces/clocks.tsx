import { BLACK, CARD_SHADOW, NAVY, type TThemed, WHITE } from '../art';
import { atRest, moves, Status } from '../change';
import { f1 } from '../geometry';
import { D, EndLine, type IDrawProps, PLATE } from '../kit';

// Each digit is six small clocks (two columns, three rows) whose hands trace its seven segments; 225° on every hand leaves a clock blank.
const SEG7 = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'] as const;
const JOIN: readonly (readonly (readonly [string, number])[])[] = [
  [
    ['a', 90],
    ['f', 180],
  ],
  [
    ['a', 270],
    ['b', 180],
  ],
  [
    ['f', 0],
    ['e', 180],
    ['g', 90],
  ],
  [
    ['b', 0],
    ['c', 180],
    ['g', 270],
  ],
  [
    ['e', 0],
    ['d', 90],
  ],
  [
    ['c', 0],
    ['d', 270],
  ],
];
const BLANK = 225;

export const digitHands = (d: number): readonly (readonly number[])[] => {
  const segs = SEG7[d] ?? SEG7[0];
  return JOIN.map((js) => {
    const on = js.filter(([seg]) => segs.includes(seg)).map(([, deg]) => deg);
    return on.length === 0 ? [BLANK, BLANK] : on.length === 1 ? [on[0] ?? 0, on[0] ?? 0] : on;
  });
};
const BLANK_DIGIT = JOIN.map(() => [BLANK, BLANK] as const);

// The four digits' hands; a leading zero stays blank, so one hour reads "1:00", never "01:00".
export const clockHands = (four: readonly number[]): readonly (readonly (readonly number[])[])[] =>
  four.map((d, i) => (i === 0 && d === 0 ? BLANK_DIGIT : digitHands(d)));

// Before a no-end session starts there is no time to spell, so every digit rests on a dash.
const DASH_DIGIT = JOIN.map((_, i) => (i === 2 ? [90, 90] : i === 3 ? [270, 270] : [BLANK, BLANK]));

const FRAME_W = 348;
const FRAME_H = 264;
const ROW_W = 328;
const COLON = 14;
const GAP = 6;
const MID = 102;
// The row under the digits is the session: a line of clocks that close one by one from the right.
const LINE_N = 14;
const LINE_STEP = 23;
const LINE_TOP = 180;

// The frame: brushed dark aluminium by night, matte white by day, black in OLED.
const GROUND: TThemed<string> = {
  light: 'radial-gradient(120% 80% at 20% 0%, #FFFFFF, transparent 60%), linear-gradient(180deg, #FAFAFD, #EAECF2)',
  dark: `repeating-linear-gradient(90deg, ${WHITE(0.014)} 0 1px, transparent 1px 3px), radial-gradient(120% 80% at 20% 0%, ${WHITE(0.06)}, transparent 60%), linear-gradient(180deg, #171A22, #0B0C11)`,
  oled: '#000000',
};
// Each small clock sits sunk into the frame: a soft shade under its top rim and a catch of light on its bottom lip.
const MINI: TThemed<{ background: string; boxShadow: string }> = {
  light: {
    background: 'radial-gradient(circle at 50% 30%, #FFFFFF, #F0F1F6 75%)',
    boxShadow: `inset 0 1.5px 2.5px ${NAVY(0.14)}, 0 0 0 1px #DCDEE8, 0 1px 0 #FFFFFF`,
  },
  dark: {
    background: 'radial-gradient(circle at 50% 30%, #20242F, #101218 75%)',
    boxShadow: `inset 0 1.5px 2.5px ${BLACK(0.7)}, 0 0 0 1px #262A35, 0 1px 0 ${WHITE(0.05)}`,
  },
  oled: { background: '#05070C', boxShadow: '0 0 0 1px #151821' },
};

interface IMini {
  m: IDrawProps['m'];
  x: number;
  y: number;
  size: number;
  hands: readonly number[];
  color: string;
  on: boolean;
  delay?: number;
}

// One small clock; its hands reach the rim, so those of its neighbours meet them and read as one stroke.
function Mini({ m, x, y, size, hands, color, on, delay = 0 }: IMini) {
  const w = Math.max(2.5, size * 0.13);
  const len = size / 2;
  const first = hands[0] ?? BLANK;
  const second = hands[1] ?? first;
  // The third hand lies under the second until a digit needs it, so it swings out instead of appearing.
  const all = [first, second, hands[2] ?? second];
  const ease = `.8s cubic-bezier(.33,1,.68,1) ${delay}ms`;
  return (
    <div
      style={{
        position: 'absolute',
        left: Number(f1(x)),
        top: Number(f1(y)),
        width: size - 1,
        height: size - 1,
        borderRadius: '50%',
        ...MINI[m.theme],
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: on ? 1 : 0.16,
          transition: moves(m) ? `opacity ${ease}` : undefined,
        }}
      >
        {all.map((deg, i) => (
          <span
            key={i}
            style={{
              position: 'absolute',
              left: Number(f1((size - 1 - w) / 2)),
              top: 0,
              width: Number(f1(w)),
              height: Number(f1(len + w / 2)),
              borderRadius: w,
              background: color,
              transformOrigin: `50% ${f1((size - 1) / 2)}px`,
              transform: `rotate(${f1(deg)}deg)`,
              transition: moves(m) ? `transform ${ease}` : undefined,
            }}
          />
        ))}
      </div>
    </div>
  );
}

interface IPlaced {
  key: number;
  x: number;
  last: boolean;
}

// Pairs of digits with a colon between them, sized so that any reading fills the same width.
const layout = (groups: readonly string[]): { digits: IPlaced[]; colons: number[]; step: number } => {
  const n = groups.join('').length;
  const k = groups.length - 1;
  const gaps = n - groups.length;
  const step = Math.floor((ROW_W - k * COLON - gaps * GAP) / (n * 2));
  let x = (FRAME_W - (n * step * 2 + k * COLON + gaps * GAP)) / 2;
  let left = n;
  const digits: IPlaced[] = [];
  const colons: number[] = [];
  groups.forEach((g, gi) => {
    if (gi > 0) {
      colons.push(x + COLON / 2);
      x += COLON;
    }
    for (let i = 0; i < g.length; i++) {
      digits.push({ key: left, x, last: gi === k });
      left -= 1;
      x += step * 2 + (i < g.length - 1 ? GAP : 0);
    }
  });
  return { digits, colons, step };
};

// A wall of small clocks whose hands swing into line to spell the time left, over a line of clocks for the session.
export default function Clocks({ m }: IDrawProps) {
  const { t, mc1 } = m;
  const rest = atRest(m);
  const groups = rest ? ['--', '--'] : m.digits.split(':');
  const { digits, colons, step } = layout(groups);
  const spelled: ReturnType<typeof clockHands> = rest
    ? digits.map(() => DASH_DIGIT)
    : clockHands(Array.from(groups.join(''), Number));
  const top = MID - step * 1.5;
  const share = (m.indef ? 1 : m.ringFrac) * LINE_N;
  const heat = m.indef ? mc1 : m.heat(m.ringFrac);
  return (
    <div
      className={PLATE}
      style={{
        position: 'absolute',
        left: 6,
        top: 22,
        width: FRAME_W,
        height: FRAME_H,
        borderRadius: 34,
        background: GROUND[m.theme],
        boxShadow: CARD_SHADOW[m.theme],
      }}
    >
      <Status m={m} style={{ position: 'absolute', left: 0, top: 14, width: FRAME_W, height: 22 }} />
      {digits.map((d, di) =>
        (spelled[di] ?? BLANK_DIGIT).map((hands, ci) => {
          const blank = hands.every((deg) => deg === BLANK);
          return (
            <Mini
              key={`${d.key}-${ci}`}
              m={m}
              x={d.x + (ci % 2) * step}
              y={top + Math.floor(ci / 2) * step}
              size={step}
              hands={hands}
              color={blank ? t.ink2 : d.last ? mc1 : t.ink}
              on={!blank}
              delay={ci * 25}
            />
          );
        }),
      )}
      {colons.map((x) => (
        <span
          key={x}
          className="afx-breath"
          style={{ position: 'absolute', left: x - 4, top: 0, width: 8, height: FRAME_H }}
        >
          {[-0.5, 0.5].map((k) => (
            <span
              key={k}
              style={{
                position: 'absolute',
                left: 0,
                top: MID + k * step - 4,
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: mc1,
              }}
            />
          ))}
        </span>
      ))}
      <div className={D}>
        {Array.from({ length: LINE_N }, (_, i) => {
          const q = Math.min(1, Math.max(0, share - i));
          // A whole clock lies flat and joins its neighbours; the one in use closes downward as its part runs out.
          return (
            <Mini
              key={i}
              m={m}
              x={(FRAME_W - LINE_N * LINE_STEP) / 2 + i * LINE_STEP}
              y={LINE_TOP}
              size={LINE_STEP}
              hands={q > 0 ? [180 - 90 * q, 180 + 90 * q] : [BLANK, BLANK]}
              color={q > 0 ? heat : t.ink2}
              on={q > 0}
            />
          );
        })}
      </div>
      <EndLine m={m} px={14} style={{ position: 'absolute', left: 10, top: 219, width: 328, textAlign: 'center' }} />
    </div>
  );
}
