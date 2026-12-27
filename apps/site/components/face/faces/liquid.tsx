import type { CSSProperties } from 'react';
import { BLACK, NAVY, WHITE } from '../art';
import { EASE_OUT, fitSize, Reading, type TPlay } from '../change';
import { alpha, arc, f1 } from '../geometry';
import { D, EndLine, type IDrawProps, Kicker, PLATE } from '../kit';

// A clear glass sphere with a pastel fill and ink digits by day; a dark sphere of light at night.
const ART = {
  light: {
    glass: 'radial-gradient(circle at 36% 28%, #FFFFFF 0%, #F3F6FC 46%, #DDE4F1 100%)',
    drop: `0 0 0 1px #D3D9E7, 0 26px 50px -22px ${NAVY(0.26)}`,
    // Glass is clearest at the centre and gathers light where the wall turns away.
    wall: `radial-gradient(circle closest-side, ${WHITE(0)} 80%, ${WHITE(0.5)} 91%, ${NAVY(0.1)} 97%, ${WHITE(0.95)} 100%)`,
    rim: `inset 0 0 0 1.5px ${WHITE(0.95)}, inset -16px -22px 40px -18px ${NAVY(0.2)}`,
    window: WHITE(0.95),
    bounce: WHITE(0.8),
    bubble: NAVY(0.2),
    tick: NAVY(0.24),
    ink: '#0B1020',
    ink2: '#2E3346',
    textShadow: `0 1px 0 ${WHITE(0.5)}`,
  },
  night: {
    glass: 'radial-gradient(circle at 50% 35%, #18213D, #070B18 75%)',
    drop: `0 26px 56px -20px ${BLACK(0.6)}`,
    wall: `radial-gradient(circle closest-side, ${WHITE(0)} 80%, ${WHITE(0.07)} 91%, ${BLACK(0.22)} 96%, ${WHITE(0.3)} 100%)`,
    rim: `inset 0 0 0 1px ${WHITE(0.12)}, inset -18px -24px 44px -16px ${BLACK(0.55)}`,
    window: WHITE(0.5),
    bounce: WHITE(0.22),
    bubble: WHITE(0.42),
    tick: WHITE(0.24),
    ink: '#FFFFFF',
    ink2: WHITE(0.92),
    textShadow: `0 2px 14px ${BLACK(0.35)}`,
  },
} as const;
const CRESTS = Array.from({ length: 17 }, (_, k) => ` Q${k * 32 + 16} ${k % 2 ? 14 : 2} ${k * 32 + 32} 8`).join('');
const CREST = `M0 8${CRESTS}`;
const WAVE = `${CREST} L520 30 L0 30 Z`;
// Each bubble starts at least its 150 px rise below the surface, so it fades out before it reaches the air.
const BUBBLES = [
  { left: 58, top: 160, d: 8, delay: 0 },
  { left: 178, top: 176, d: 5, delay: -1.6 },
  { left: 112, top: 190, d: 11, delay: -3.1 },
  { left: 200, top: 164, d: 7, delay: -2.4 },
] as const;
const R = 130;
// Graduations at a quarter, a half and three quarters full, set into the right wall of the glass.
const GRADS = [0.75, 0.5, 0.25]
  .map((q) => {
    const y = 2 * R * (1 - q);
    const x = R + Math.sqrt(R * R - (y - R) ** 2);
    return `M${f1(x - 18)} ${f1(y)}H${f1(x - 9)}`;
  })
  .join('');
// A softbox bent round the shoulder of the sphere, its small echo, and the light leaving on the far side.
const WINDOW = arc(107, -58, -20, R, R);
const ECHO = arc(107, -10, -7, R, R);
const BOUNCE = arc(117, 118, 160, R, R);
const NIGHT_GLASS = '#070B18';
const deep = (c: string, pct: number): string => `color-mix(in srgb, ${c} ${pct}%, ${NIGHT_GLASS})`;
const pale = (c: string, pct: number): string => `color-mix(in srgb, ${c} ${pct}%, #FFFFFF)`;

// The old figure sinks out of sight and the new one floats up to its place.
const surface: TPlay = (now, old) => {
  const o = { duration: 560, easing: EASE_OUT };
  now.animate(
    [
      { transform: 'translateY(22%)', opacity: 0 },
      { transform: 'translateY(0)', opacity: 1 },
    ],
    o,
  );
  old.animate(
    [
      { transform: 'translateY(0)', opacity: 1 },
      { transform: 'translateY(22%)', opacity: 0 },
    ],
    { ...o, duration: 320 },
  );
};

// The figures stand in the liquid: below the surface the same figures are drawn bent, as water bends a straw.
export default function Liquid({ m }: IDrawProps) {
  const light = !m.night;
  const a = light ? ART.light : ART.night;
  const hc = m.heat(m.frac);
  // At night the liquid is a deep glow of its colour, so the white digits keep their contrast where they cross it.
  const plane = light ? pale(hc, 18) : deep(hc, 78);
  const front = light ? pale(hc, 34) : deep(hc, 46);
  const meniscus = light ? WHITE(0.95) : pale(hc, 45);
  const fill = light
    ? `linear-gradient(180deg, ${pale(hc, 34)}, ${pale(hc, 46)} 90px, ${pale(hc, 60)} 230px)`
    : `linear-gradient(180deg, ${deep(hc, 46)}, ${deep(hc, 36)} 90px, ${deep(hc, 22)} 230px)`;
  // Empty drops the surface below the glass too, so no wave is left showing at the bottom.
  const empty = m.ringFrac <= 0;
  const level = empty ? 290 : Math.round(2 * R * (1 - m.ringFrac));
  const pool = Math.max(0, Math.min(64, 2 * R - level));
  const floor = light ? alpha(pale(hc, 70), 0x73) : empty ? BLACK(0.5) : alpha(hc, 0x40);
  const fs = fitSize(m.digits, 78, 226);
  const figures = (part: CSSProperties) => (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: 2 * R,
        height: 2 * R,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'clip-path .95s linear',
        ...part,
      }}
    >
      <Reading
        m={m}
        play={surface}
        mark="currentColor"
        style={{ fontSize: fs, fontWeight: 600, letterSpacing: '-0.05em' }}
      />
    </div>
  );
  const label: CSSProperties = { position: 'absolute', left: 30, width: 2 * R - 60, textAlign: 'center' };
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: 80,
          top: 264,
          width: 200,
          height: 30,
          borderRadius: '50%',
          background: `radial-gradient(closest-side, ${floor}, transparent)`,
        }}
      />
      <div
        className={PLATE}
        style={{
          position: 'absolute',
          left: 50,
          top: 16,
          width: 2 * R,
          height: 2 * R,
          borderRadius: '50%',
          overflow: 'hidden',
          isolation: 'isolate',
          background: a.glass,
          boxShadow: a.drop,
        }}
      >
        <div
          className="af-tr"
          style={{ position: 'absolute', left: 0, width: 2 * R, top: level, height: 290, background: fill }}
        >
          <svg
            className="afx-wl2"
            style={{ position: 'absolute', left: -64, top: -25 }}
            width="520"
            height="30"
            viewBox="0 0 520 30"
            aria-hidden="true"
          >
            <path d={WAVE} style={{ fill: plane }} />
            <path d={CREST} fill="none" strokeWidth="1" opacity=".55" style={{ stroke: meniscus }} />
          </svg>
          <svg
            className="afx-wl"
            style={{ position: 'absolute', left: 0, top: -13 }}
            width="520"
            height="14"
            viewBox="0 0 520 14"
            aria-hidden="true"
          >
            <path d={`${CREST} L520 14 L0 14 Z`} style={{ fill: front }} />
            <path d={CREST} fill="none" strokeWidth="1.6" strokeLinecap="round" style={{ stroke: meniscus }} />
          </svg>
          {BUBBLES.map((b) => (
            <span
              key={b.left}
              className={`afx-rise ${D}`}
              data-delay={b.delay}
              style={{
                position: 'absolute',
                left: b.left,
                top: b.top,
                width: b.d,
                height: b.d,
                borderRadius: '50%',
                border: `1px solid ${a.bubble}`,
                background: `radial-gradient(circle at 35% 30%, ${WHITE(0.75)}, ${WHITE(0)} 45%)`,
              }}
            />
          ))}
        </div>
        <div
          style={{
            position: 'absolute',
            left: 34,
            top: 2 * R - pool,
            width: 192,
            height: pool * 1.5,
            borderRadius: '50%',
            background: `radial-gradient(closest-side, ${alpha(light ? WHITE(1) : pale(hc, 70), light ? 0x99 : 0x66)}, transparent)`,
          }}
        />
        <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: a.wall, boxShadow: a.rim }} />
        <svg
          style={{ position: 'absolute', left: 0, top: 0 }}
          width={2 * R}
          height={2 * R}
          viewBox={`0 0 ${2 * R} ${2 * R}`}
          fill="none"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d={WINDOW} strokeWidth="13" opacity=".34" style={{ stroke: a.window }} />
          <path d={WINDOW} strokeWidth="6" opacity=".6" style={{ stroke: a.window }} />
          <path d={ECHO} strokeWidth="6" opacity=".6" style={{ stroke: a.window }} />
          <path d={BOUNCE} strokeWidth="3" opacity=".7" style={{ stroke: a.bounce }} />
          <path className={D} d={GRADS} strokeWidth="1.2" style={{ stroke: a.tick }} />
        </svg>
        <div style={{ color: a.ink, textShadow: a.textShadow }}>
          <Kicker
            m={m}
            color={a.ink2}
            style={{ ...label, top: R - fs / 2 - 27, lineHeight: 1.1, whiteSpace: 'nowrap' }}
          />
          {figures({ clipPath: `inset(0 0 ${Math.max(0, 2 * R - level)}px 0)` })}
          {figures({
            clipPath: `inset(${Math.min(2 * R, level)}px 0 0 0)`,
            transform: 'translateX(3px) scaleX(1.045)',
          })}
          <EndLine
            m={m}
            px={14}
            style={{ ...label, top: R + fs / 2 + 7, lineHeight: 1.2, color: a.ink2, textWrap: 'balance' }}
          />
        </div>
      </div>
    </>
  );
}
