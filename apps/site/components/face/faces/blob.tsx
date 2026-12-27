import type { CSSProperties } from 'react';
import { BLACK, WHITE } from '../art';
import { EASE_OUT, fitSize, Reading, Status, type TPlay } from '../change';
import { alpha } from '../geometry';
import { card, D, EndLine, type IDrawProps, PLATE } from '../kit';

// A pearl of folded pastel light by day; a drop of deep, lit colour at night.
const ART = {
  light: {
    ground:
      'radial-gradient(110% 80% at 25% 0%, #FFFFFF, transparent 55%), linear-gradient(170deg, #F6F7FC 0%, #EEF0F8 60%, #E8EAF5 100%)',
    lamp: '#7FE0B4',
    hues: ['#8CCBFF', '#B49CFF', '#FFB0DC'],
    core: '#FFFFFF',
    fold: WHITE(0.95),
    rim: `inset 0 0 34px ${WHITE(0.8)}, inset 0 0 0 1px ${WHITE(0.95)}`,
    halo: 0.55,
    gloss: WHITE(1),
    mist: 'rgba(240,242,250,.94)',
    clear: 'rgba(240,242,250,0)',
  },
  night: {
    ground: 'radial-gradient(110% 80% at 85% 0%, #10142B, transparent 60%), #05060E',
    lamp: '',
    hues: ['#3FB8FF', '#7B5CFF', '#FF7DD8'],
    core: '#0A0C1E',
    fold: WHITE(0.6),
    rim: `inset 0 0 30px ${WHITE(0.22)}, inset 0 0 0 1px ${WHITE(0.2)}`,
    halo: 0.45,
    gloss: WHITE(0.85),
    mist: 'rgba(5,6,14,.9)',
    clear: 'rgba(5,6,14,0)',
  },
} as const;
const OLED = { ground: '#000000', mist: BLACK(0.9), clear: BLACK(0) } as const;
const SHAPE = '42% 58% 63% 37% / 45% 41% 59% 55%';
// The drop is larger than its corner of the card and runs off the right edge.
const BOX = { left: 112, top: -30, width: 248, height: 248 } as const;

// The figure leaving spreads into the fluid and the new one gathers out of it.
const gather: TPlay = (now, old) => {
  now.animate(
    [
      { transform: 'scale(.86)', opacity: 0 },
      { transform: 'scale(1)', opacity: 1 },
    ],
    { duration: 520, easing: EASE_OUT },
  );
  old.animate(
    [
      { transform: 'scale(1)', opacity: 1 },
      { transform: 'scale(1.12)', opacity: 0 },
    ],
    { duration: 360, easing: EASE_OUT },
  );
};

// A sheet of coloured light inside the drop: dense at its edge, clear in the middle, bright along one fold.
const sheet = (left: number, top: number, size: number, radius: string, c: string, fold: string): CSSProperties => ({
  position: 'absolute',
  left,
  top,
  width: size,
  height: size,
  borderRadius: radius,
  boxShadow: `inset 0 0 ${Math.round(size * 0.3)}px ${c}, inset 5px 7px 14px -6px ${fold}`,
});

const pool = (left: number, top: number, size: number, c: string): CSSProperties => ({
  position: 'absolute',
  left,
  top,
  width: size,
  height: size,
  borderRadius: '50%',
  background: `radial-gradient(closest-side, ${c}, transparent)`,
});

// A large drop of fluid light whose folds turn inside it. It draws in as the time runs down.
export default function Blob({ m }: IDrawProps) {
  const a = m.night ? ART.night : ART.light;
  const oled = m.theme === 'oled';
  const mist = oled ? OLED.mist : a.mist;
  const clear = oled ? OLED.clear : a.clear;
  const dayLamp = m.lampValue === m.t.lamp ? ART.light.lamp : `color-mix(in srgb, ${m.lamp} 50%, #FFFFFF)`;
  const tint = (pct: number): string => `color-mix(in srgb, ${m.accent} ${pct}%, ${a.core})`;
  // A resting state is one colour in several depths.
  const [lead, c1, c2, c3] = m.multi
    ? [m.night ? m.lamp : dayLamp, a.hues[0], a.hues[1], a.hues[2]]
    : m.night
      ? [tint(90), tint(50), tint(70), tint(35)]
      : [tint(42), tint(22), tint(32), tint(16)];
  const scale = (0.74 + 0.26 * (m.indef ? 1 : m.ringFrac)).toFixed(3);
  return (
    <div className={PLATE} style={card(m, { background: oled ? OLED.ground : a.ground })}>
      <div className="af-tr" style={{ position: 'absolute', ...BOX, transform: `scale(${scale})` }}>
        <div style={{ position: 'absolute', inset: -34, opacity: a.halo }}>
          <div
            className="afx-breath"
            style={{
              position: 'absolute',
              inset: 0,
              background: `radial-gradient(closest-side, ${alpha(c2, 0xb3)} 50%, ${alpha(lead, 0x59)} 74%, transparent)`,
            }}
          />
        </div>
        <div
          className="afx-morph"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: SHAPE,
            overflow: 'hidden',
            isolation: 'isolate',
            background: `radial-gradient(circle at 26% 66%, ${lead} 0%, transparent 52%), radial-gradient(circle at 74% 22%, ${c1} 0%, transparent 56%), radial-gradient(circle at 78% 82%, ${c3} 0%, transparent 50%), ${c2}`,
          }}
        >
          <div className="afx-drift" style={pool(62, 40, 150, a.core)} />
          <div className="afx-spinS" style={sheet(-26, 34, 204, '46% 54% 60% 40% / 52% 44% 56% 48%', lead, a.fold)} />
          <div className="afx-drift2" style={sheet(66, -20, 196, '58% 42% 44% 56% / 44% 58% 42% 56%', c1, a.fold)} />
          <div className="afx-drift" style={sheet(74, 84, 172, '40% 60% 52% 48% / 60% 46% 54% 40%', c3, a.fold)} />
          <div style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', boxShadow: a.rim }} />
        </div>
        {[
          { left: 58, top: 46, width: 74, height: 26, tilt: -34 },
          { left: 46, top: 84, width: 12, height: 12, tilt: 0 },
        ].map(({ tilt, ...box }) => (
          <div
            key={box.left}
            className={D}
            style={{
              position: 'absolute',
              ...box,
              borderRadius: '50%',
              transform: `rotate(${tilt}deg)`,
              background: `radial-gradient(closest-side, ${a.gloss}, transparent)`,
            }}
          />
        ))}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 122,
          width: 332,
          height: 160,
          background: `linear-gradient(0deg, ${mist} 22%, ${clear})`,
        }}
      />
      <Status m={m} style={{ position: 'absolute', left: 24, top: 22, lineHeight: 1.1, whiteSpace: 'nowrap' }} />
      <div
        style={{
          position: 'absolute',
          left: 22,
          top: 142,
          width: 292,
          height: 122,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          alignItems: 'flex-start',
          gap: 5,
          color: m.night ? '#FFFFFF' : m.t.ink,
        }}
      >
        <Reading
          m={m}
          play={gather}
          mark="currentColor"
          style={{ fontSize: fitSize(m.digits, 90, 290), fontWeight: 600, letterSpacing: '-0.06em', marginLeft: -3 }}
        />
        <EndLine m={m} px={15} style={{ lineHeight: 1.15 }} />
      </div>
    </div>
  );
}
