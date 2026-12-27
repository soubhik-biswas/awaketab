import type { CSSProperties } from 'react';
import { BLACK, NAVY, WHITE } from '../art';
import { fitSize, Reading, type TPlay } from '../change';
import { alpha } from '../geometry';
import { card, D, DISPLAY, EndLine, type IDrawProps, Kicker, lmin, PLATE } from '../kit';

// A white-washed brick wall by day, with the tube glow in the deep accent; a dark wall at night.
const WALL = {
  light: { bg: '#F6F4F8', brick: 'rgba(11,16,32,.06)' },
  night: { bg: '#0C080E', brick: WHITE(0.035) },
};
// Running bond: each course of 56 × 24 bricks sits half a brick along from the one below.
const bricks = (c: string): string =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='56' height='48'><path d='M0 .5H56M0 24.5H56M.5 0V24M28.5 24V48' stroke='${c}' fill='none'/></svg>`,
  )}")`;
const VIOLET = { light: '#6633F5', night: '#9F7BFF' };
// The session is one long tube bent round the sign from the top centre; it goes dark from its far end.
const LOOP = 'M166 17H279A36 36 0 0 1 315 53V229A36 36 0 0 1 279 265H53A36 36 0 0 1 17 229V53A36 36 0 0 1 53 17H165.9';

type TLevel = 'full' | 'low' | 'off';

// A lit tube: a pale core, the gas colour around it, then a soft halo; by day the tube also casts a shadow on the wall.
const tube = (level: TLevel, light: boolean, c: string, cold: string): CSSProperties => {
  const cast = `3px 7px 6px ${NAVY(0.12)}`;
  if (level === 'off') return { color: cold, textShadow: light ? cast : `0 1px 1px ${BLACK(0.8)}` };
  if (light)
    return {
      color: c,
      textShadow:
        level === 'full'
          ? `0 0 1px ${c}, 0 0 6px ${alpha(c, 0x66)}, 0 0 16px ${alpha(c, 0x2e)}, ${cast}`
          : `0 0 1px ${c}, 0 0 6px ${alpha(c, 0x40)}, ${cast}`,
    };
  return level === 'full'
    ? {
        color: `color-mix(in srgb, ${c} 40%, #FFFFFF)`,
        textShadow: `0 0 1px ${c}, 0 0 3px ${c}, 0 0 8px ${alpha(c, 0xb3)}, 0 0 18px ${alpha(c, 0x80)}, 0 0 34px ${alpha(c, 0x40)}`,
      }
    : {
        color: `color-mix(in srgb, ${c} 72%, #FFFFFF)`,
        textShadow: `0 0 2px ${c}, 0 0 7px ${alpha(c, 0x80)}, 0 0 18px ${alpha(c, 0x33)}`,
      };
};

// A tube strikes: the gas catches, dips once and settles, while the one switched off cools.
const strike: TPlay = (now, old) => {
  now.animate([{ opacity: 0 }, { opacity: 0.85, offset: 0.25 }, { opacity: 0.45, offset: 0.45 }, { opacity: 1 }], {
    duration: 520,
    easing: 'ease-out',
  });
  old.animate([{ opacity: 0.7 }, { opacity: 0 }], { duration: 480, easing: 'ease-out' });
};

// Bare neon on a brick wall: the time in the state colour, inside one violet tube as long as the session left.
export default function Neon({ m }: IDrawProps) {
  const light = !m.night;
  const acc = m.accent;
  const wall = light ? WALL.light : WALL.night;
  const sign = m.multi ? VIOLET[light ? 'light' : 'night'] : acc;
  // The tubes burn full while awake, hum low while held or waiting, and go cold when time is up.
  const level: TLevel = m.st === 'up' ? 'off' : m.multi ? 'full' : 'low';
  const lit = level !== 'off';
  const full = level === 'full';
  const share = m.indef ? 1 : m.ringFrac;
  const room = light
    ? `linear-gradient(155deg, ${WHITE(0.7)}, transparent 45%), radial-gradient(130% 100% at 50% 45%, transparent 55%, ${NAVY(0.06)})`
    : `radial-gradient(130% 100% at 50% 45%, transparent 55%, ${BLACK(0.55)})`;
  // Unseen in the dark, the bricks near a lit tube show in its light.
  const reveal = 'radial-gradient(58% 46% at 50% 50%, #000, transparent)';
  const run = { strokeDasharray: `${(share * 100).toFixed(2)} 200` };
  const glass = light ? NAVY(0.12) : WHITE(0.09);
  return (
    <div
      className={PLATE}
      style={card(m, {
        backgroundColor: wall.bg,
        backgroundImage: `${room}, ${bricks(wall.brick)}`,
        backgroundPosition: 'center',
      })}
    >
      {lit && (
        <div
          className={D}
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: alpha(acc, full ? (light ? 0x1f : 0x30) : 0x17),
            backgroundImage: bricks(light ? NAVY(0.09) : WHITE(full ? 0.22 : 0.1)),
            backgroundPosition: 'center',
            maskImage: reveal,
            WebkitMaskImage: reveal,
          }}
        />
      )}
      <svg
        style={{ position: 'absolute', left: 0, top: 0 }}
        width="332"
        height="282"
        viewBox="0 0 332 282"
        fill="none"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {light && <path d={LOOP} transform="translate(3 6)" strokeWidth="5" style={{ stroke: NAVY(0.08) }} />}
        <path d={LOOP} strokeWidth="6" style={{ stroke: glass }} />
        <path d={LOOP} strokeWidth="2" style={{ stroke: wall.bg, strokeOpacity: 0.7 }} />
        {lit && share > 0 && (
          <g strokeLinecap="round">
            {full && (
              <path
                className="af-tr"
                d={LOOP}
                pathLength={100}
                strokeWidth="22"
                style={{ stroke: alpha(sign, light ? 0x12 : 0x1c), ...run }}
              />
            )}
            <path
              className="af-tr"
              d={LOOP}
              pathLength={100}
              strokeWidth="12"
              style={{ stroke: alpha(sign, light ? 0x26 : 0x40), ...run }}
            />
            <path
              className="af-tr"
              d={LOOP}
              pathLength={100}
              strokeWidth="5"
              style={{ stroke: light || !full ? sign : `color-mix(in srgb, ${sign} 55%, #FFFFFF)`, ...run }}
            />
          </g>
        )}
        <path className={D} d="M154 17H178" strokeWidth="11" style={{ stroke: light ? '#5C6275' : '#262230' }} />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: 30,
          top: 34,
          width: 272,
          height: 214,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
        }}
      >
        <span className="afx-flick">
          <Kicker
            m={m}
            style={{
              fontFamily: DISPLAY,
              fontStretch: '125%',
              fontSize: lmin(18),
              fontWeight: 600,
              whiteSpace: 'nowrap',
              ...tube(level, light, sign, m.t.ink2),
            }}
          />
        </span>
        <Reading
          m={m}
          play={strike}
          mark="inherit"
          style={{
            fontSize: fitSize(m.digits, 98, 268, 0.6),
            fontWeight: 400,
            letterSpacing: '-0.03em',
            whiteSpace: 'nowrap',
            ...tube(level, light, acc, m.t.ink2),
          }}
        />
        <EndLine m={m} px={15} style={{ whiteSpace: 'nowrap' }} />
      </div>
    </div>
  );
}
