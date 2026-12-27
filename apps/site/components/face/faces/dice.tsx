import type { CSSProperties } from 'react';
import { BLACK, NAVY, onAccent, themed, type TThemed, WHITE } from '../art';
import { atRest, crossFade, EASE_OUT, fitSize, moves, Reading, Status, Swap, type TPlay } from '../change';
import { EndLine, type IDrawProps } from '../kit';

const SIZE = 70;
// Nine places in reading order; a real die stops at six, so seven to nine fill the middle row and the centre.
const PIPS: readonly (readonly number[])[] = [
  [],
  [4],
  [2, 6],
  [2, 4, 6],
  [0, 2, 6, 8],
  [0, 2, 4, 6, 8],
  [0, 2, 3, 5, 6, 8],
  [0, 2, 3, 4, 5, 6, 8],
  [0, 1, 2, 3, 5, 6, 7, 8],
  [0, 1, 2, 3, 4, 5, 6, 7, 8],
];
const BODY: TThemed<CSSProperties> = {
  light: {
    background: 'linear-gradient(145deg, #2C3346, #0B1020)',
    boxShadow: `inset 0 2px 2px ${WHITE(0.22)}, 0 12px 18px ${NAVY(0.22)}`,
  },
  dark: {
    background: 'linear-gradient(145deg, #FFFFFF, #C6CDDB)',
    boxShadow: `inset 0 -3px 4px ${NAVY(0.16)}, 0 14px 20px ${BLACK(0.5)}`,
  },
  oled: { background: 'linear-gradient(145deg, #F1F3F8, #B4BCCC)', boxShadow: `inset 0 -3px 4px ${NAVY(0.18)}` },
};
const PIP: TThemed<string> = { light: '#FFFFFF', dark: '#0B1020', oled: '#0B1020' };

const tumble: TPlay = (now, old, i) => {
  const o = { duration: i < 2 ? 760 : 520, easing: EASE_OUT };
  const view = 'perspective(320px)';
  now.animate(
    [
      { transform: `${view} translateY(-26%) rotateX(88deg)`, opacity: 0 },
      { transform: `${view} rotateX(0)`, opacity: 1 },
    ],
    o,
  );
  old.animate(
    [
      { transform: `${view} rotateX(0)`, opacity: 1 },
      { transform: `${view} translateY(26%) rotateX(-88deg)`, opacity: 0 },
    ],
    o,
  );
};

// Four dice for the four figures, rolling over to each new value, with the time written out below.
export default function Dice({ m }: IDrawProps) {
  const on = moves(m);
  const four = atRest(m) ? [0, 0, 0, 0] : m.four;
  const die = (accent: boolean) => (v: string) => (
    <span
      style={{
        display: 'block',
        position: 'relative',
        width: SIZE,
        height: SIZE,
        borderRadius: 17,
        ...themed(m.theme, BODY),
        ...(accent
          ? { background: `linear-gradient(145deg, ${WHITE(0.3)}, transparent 60%), ${m.accent}` }
          : undefined),
      }}
    >
      {(PIPS[Number(v)] ?? []).map((p) => (
        <span
          key={p}
          style={{
            position: 'absolute',
            left: 11 + (p % 3) * 18,
            top: 11 + Math.floor(p / 3) * 18,
            width: 12,
            height: 12,
            borderRadius: '50%',
            background: accent ? onAccent(m.night) : PIP[m.theme],
          }}
        />
      ))}
    </span>
  );
  const colon: CSSProperties = { width: 8, height: 8, borderRadius: '50%', background: m.accent };
  const dice = four.map((d, i) => (
    <Swap key={i} v={String(d)} i={i} on={on} play={tumble} render={die(i > 1)} style={{ flex: 'none' }} />
  ));
  return (
    <>
      <Status m={m} style={{ position: 'absolute', left: 0, top: 36, width: 360 }} />
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 82,
          width: 360,
          height: 84,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 9,
        }}
      >
        {dice.slice(0, 2)}
        <span className="afx-blink" style={{ display: 'flex', flexDirection: 'column', gap: 16, margin: '0 2px' }}>
          <span style={colon} />
          <span style={colon} />
        </span>
        {dice.slice(2)}
      </div>
      <div style={{ position: 'absolute', left: 0, top: 186, width: 360 }}>
        <Reading
          m={m}
          play={crossFade}
          style={{ fontSize: fitSize(m.digits, 54), fontWeight: 700, letterSpacing: '-0.04em' }}
        />
      </div>
      <div style={{ position: 'absolute', left: 0, top: 254, width: 360, textAlign: 'center' }}>
        <EndLine m={m} px={15} />
      </div>
    </>
  );
}
