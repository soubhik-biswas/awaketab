import { CARD_SHADOW, themed, type TThemed } from '../art';
import {
  atRest,
  EASE_OUT,
  fitSize,
  minuteAway,
  moves,
  parts,
  Reading,
  crossFade,
  Status,
  Swap,
  type TPlay,
} from '../change';
import { alpha } from '../geometry';
import { column, EndLine, type IDrawProps, PLATE } from '../kit';

const GROUND: TThemed<string> = {
  light: 'linear-gradient(180deg, #FFFFFF, #F3F4F8)',
  dark: 'linear-gradient(180deg, #1A1D26, #101218)',
  oled: '#000000',
};

// The row moves one place to the left: the next minute steps into the middle.
const step: TPlay = (now, old) => {
  const o = { duration: 560, easing: EASE_OUT };
  now.animate(
    [
      { transform: 'translateX(60%)', opacity: 0 },
      { transform: 'none', opacity: 1 },
    ],
    o,
  );
  old.animate(
    [
      { transform: 'none', opacity: 1 },
      { transform: 'translateX(-60%)', opacity: 0 },
    ],
    o,
  );
};

// One minute at a time: the minute just gone, the one running and the one to come, in a stepper's pill.
export default function Stepper({ m }: IDrawProps) {
  const on = moves(m);
  const { a, b } = parts(m);
  const way = m.indef ? 1 : -1;
  const side = (n: number) => (b ? minuteAway(m, n) : '');
  const sideFs = a.length > 2 ? 22 : 34;
  const cell = {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: sideFs,
    fontWeight: 600,
    color: m.t.ink2,
  } as const;
  return (
    <div style={column(20)}>
      <Status m={m} />
      <div
        className={PLATE}
        style={{
          width: 324,
          height: 124,
          borderRadius: 62,
          overflow: 'hidden',
          background: themed(m.theme, GROUND),
          boxShadow: CARD_SHADOW[m.theme],
          display: 'flex',
          lineHeight: 1,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        <span style={cell}>
          <Swap v={side(-way)} on={on} play={step} />
        </span>
        <span
          style={{
            width: 148,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            background: alpha(m.accent, 0x1a),
            borderLeft: `2px solid ${alpha(m.accent, 0x73)}`,
            borderRight: `2px solid ${alpha(m.accent, 0x73)}`,
          }}
        >
          <Swap
            v={a}
            on={on}
            play={step}
            style={{ fontSize: fitSize(a, 86, 128), fontWeight: 800, letterSpacing: '-0.04em' }}
          />
          <span
            className="af-tr"
            style={{
              position: 'absolute',
              left: 0,
              bottom: 0,
              height: 6,
              width: b ? `${((m.s / 60) * 100).toFixed(1)}%` : '100%',
              background: m.accent,
            }}
          />
        </span>
        <span style={cell}>
          <Swap v={side(way)} on={on} play={step} />
        </span>
      </div>
      {!atRest(m) && (
        <Reading m={m} play={crossFade} style={{ fontSize: 30, fontWeight: 600, letterSpacing: '-0.02em' }} />
      )}
      <EndLine m={m} px={15} />
    </div>
  );
}
