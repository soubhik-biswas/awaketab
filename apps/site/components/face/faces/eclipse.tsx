import { Fragment } from 'react';
import { crossFade, fitSize, moves, Swap } from '../change';
import { alpha, f1 } from '../geometry';
import { card, D, type IDrawProps, Kicker, L, lmin, PLATE, Stars, type TStar } from '../kit';

// A bright sky and a slate moon by day; a night sky at night.
const ART = {
  light: {
    sky: 'radial-gradient(90% 90% at 78% 50%, #FFFFFF, #E7ECF6 72%)',
    // The sky darkens overhead toward totality while the horizon keeps a sunset all round, as in a real eclipse.
    dusk: 'linear-gradient(180deg, #7E89B8 0%, #A3A6CB 48%, #E6BFA9 100%)',
    wash: [255, 206, 130, 0.6],
    corona: [
      [255, 232, 190, 1],
      [255, 226, 180, 0.7],
      [255, 238, 214, 0.35],
    ],
    ray: [255, 244, 222],
    moon: 'radial-gradient(circle at 40% 35%, #3A4158, #1B2030 72%)',
    bead: '#FFF6E0',
    beadGlow: 'rgba(255,196,110,.95)',
    sunGlow: '0 0 0 1px rgba(214,150,50,.25), 0 0 54px 6px rgba(255,190,110,.6)',
    rim: 'rgba(255,226,180,.6)',
  },
  night: {
    sky: 'radial-gradient(90% 90% at 78% 50%, #0B0D1C, #010207 72%)',
    dusk: 'linear-gradient(180deg, #02030C 0%, #070818 52%, #3A1D22 100%)',
    wash: [255, 190, 110, 0.3],
    corona: [
      [255, 246, 226, 1],
      [255, 218, 168, 0.55],
      [159, 143, 255, 0.2],
    ],
    ray: [255, 242, 220],
    moon: 'radial-gradient(circle at 40% 35%, #131726, #03040B 72%)',
    bead: '#FFFFFF',
    beadGlow: 'rgba(255,250,235,.95)',
    sunGlow: '0 0 54px 6px rgba(255,214,150,.55)',
    rim: 'rgba(255,222,170,.55)',
  },
} as const;
const OLED_SKY = '#000000';
// Limb darkening: the sun is whitest at its centre and warmer toward its edge.
const SUN = 'radial-gradient(circle, #FFFFFF 0%, #FFF9E9 40%, #FFEFC8 66%, #FFDC9E 90%, #FFC877 100%)';
// The pink rim of the chromosphere, seen only in totality.
const CHROMOSPHERE = '0 0 0 1.5px rgba(255,96,132,.6), 0 0 12px 1px rgba(255,96,132,.4)';
const STARS: readonly TStar[] = [
  [30, 26],
  [22, 238],
  [58, 14, 1.5],
  [300, 30],
  [312, 226],
  [116, 20, 1.5],
  [44, 262, 1.5],
  [226, 16, 1.5],
  [270, 258],
  [96, 264, 1.5],
  [318, 122, 1.5],
  [12, 128, 1.5],
];

// The moon is a little wider than the sun; both ride the card's middle line and meet at its centre.
const MID_X = 166;
const MID_Y = 141;
const SUN_R = 96;
const MOON_R = 104;
const SUN_AWAY = 104;
const MOON_AWAY = 54;
const HALO = 200;

type TRgb = readonly [number, number, number];
const tint = ([r, g, b, a]: readonly [number, number, number, number]): string => `rgba(${r},${g},${b},${a})`;
const rgba = ([r, g, b]: TRgb, a: number): string => `rgba(${r},${g},${b},${a.toFixed(2)})`;
// Fine streamers of uneven length and strength, brightest along the sun's equator.
const filaments = (c: TRgb): string =>
  `conic-gradient(from 4deg, ${Array.from({ length: 45 }, (_, i) => {
    const from = i * 8;
    const side = Math.abs(Math.sin((from * Math.PI) / 180));
    const on = 0.14 + 0.34 * side + ((i * 13) % 7) * 0.05;
    return `${rgba(c, 0)} ${from}deg, ${rgba(c, on)} ${from + 2 + ((i * 5) % 4)}deg, ${rgba(c, 0.04)} ${from + 8}deg`;
  }).join(', ')})`;
const RAY_MASK =
  'radial-gradient(circle, transparent 0 92px, #000 98px, rgba(0,0,0,.5) 128px, rgba(0,0,0,.14) 160px, transparent 196px)';
const clamp = (n: number): number => Math.min(1, Math.max(0, n));
const o2 = (n: number): number => Number(clamp(n).toFixed(2));

// The time rides on the moon, which slides over the sun: totality, with its corona, arrives when time is up.
export default function Eclipse({ m }: IDrawProps) {
  const light = !m.night;
  const a = light ? ART.light : ART.night;
  const q = m.indef ? 1 : m.ringFrac;
  const covered = 1 - q;
  const sunX = MID_X + SUN_AWAY * q;
  const apart = (SUN_AWAY + MOON_AWAY) * q;
  // The moon covers the sun whole once their centres are as close as the difference of their radii.
  const total = apart <= MOON_R - SUN_R;
  // The moon is dark in every theme, so the light theme's deep state colours are lifted to read on it.
  const state = light ? `color-mix(in srgb, ${m.accent} 45%, #FFFFFF)` : m.accent;
  const on = moves(m);
  const chars = Array.from(m.digits);
  const fs = fitSize(m.digits, m.compact ? 64 : 60, 176);
  const pip = Number((fs * 0.17).toFixed(1));
  const phrases = m.endLine.split(' · ');
  const [inner, middle, outer] = a.corona;
  return (
    <div className={PLATE} style={card(m, { background: m.theme === 'oled' ? OLED_SKY : a.sky })}>
      <div style={{ position: 'absolute', inset: 0, background: a.dusk, opacity: o2(covered ** 1.6) }} />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: o2(0.3 + 0.7 * q),
          background: `radial-gradient(250px circle at ${f1(sunX)}px ${MID_Y}px, ${tint(a.wash)}, transparent)`,
        }}
      />
      {m.night && (
        <div style={{ position: 'absolute', inset: 0, opacity: o2(0.35 + 0.65 * covered) }}>
          <Stars pts={STARS} colors={['#FFFFFF', '#FFE9C8']} step={0.4} />
        </div>
      )}
      <div
        className="af-tr"
        style={{
          position: 'absolute',
          left: -HALO,
          top: MID_Y - HALO,
          width: 2 * HALO,
          height: 2 * HALO,
          transform: `translateX(${f1(sunX)}px)`,
        }}
      >
        <div style={{ position: 'absolute', inset: 0, opacity: o2(0.25 + 0.75 * covered) }}>
          <div
            className="afx-breath"
            style={{
              position: 'absolute',
              inset: 0,
              background: `radial-gradient(circle, ${tint(inner)} 0 94px, ${tint(middle)} 110px, ${tint(outer)} 142px, transparent 192px)`,
            }}
          />
        </div>
        <div
          className={D}
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            background: filaments(a.ray),
            maskImage: RAY_MASK,
            WebkitMaskImage: RAY_MASK,
            opacity: o2(covered ** 3),
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: HALO - SUN_R,
            top: HALO - SUN_R,
            width: 2 * SUN_R,
            height: 2 * SUN_R,
            borderRadius: '50%',
            background: SUN,
            boxShadow: a.sunGlow,
          }}
        />
      </div>
      <div
        className="af-tr"
        style={{
          position: 'absolute',
          left: MID_X - MOON_R,
          top: MID_Y - MOON_R,
          width: 2 * MOON_R,
          height: 2 * MOON_R,
          transform: `translateX(${f1(-MOON_AWAY * q)}px)`,
          borderRadius: '50%',
          background: a.moon,
          boxShadow: total
            ? `inset 0 0 0 1px rgba(255,255,255,.05), ${CHROMOSPHERE}`
            : `inset 0 0 0 1px rgba(255,255,255,.08), inset -5px 0 14px -6px ${a.rim}`,
        }}
      >
        {m.hollow && (
          <span
            style={{
              position: 'absolute',
              inset: 6,
              borderRadius: '50%',
              border: `2px dashed ${state}`,
              opacity: 0.85,
            }}
          />
        )}
        <span
          style={{
            position: 'absolute',
            left: 198,
            top: 71,
            width: 12,
            height: 12,
            borderRadius: '50%',
            background: a.bead,
            boxShadow: `0 0 26px 11px ${a.beadGlow}`,
            // The diamond ring: the last bead of sunlight at the moon's edge, gone once totality begins.
            opacity: total ? 0 : o2((0.13 - q) / 0.05),
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 2 * MOON_R,
            height: 2 * MOON_R,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 9,
            textAlign: 'center',
          }}
        >
          <Kicker m={m} color={state} style={{ maxWidth: 150, fontWeight: 500 }} />
          <span
            style={{
              display: 'flex',
              alignItems: 'center',
              fontSize: fs,
              fontWeight: 500,
              letterSpacing: '-0.04em',
              lineHeight: 1,
              fontVariantNumeric: 'tabular-nums',
              color: '#FFFFFF',
            }}
          >
            {chars.map((ch, i) => {
              const key = chars.length - i;
              if (ch !== ':') return <Swap key={key} v={ch} on={on} play={crossFade} i={i} />;
              // The colon is two small suns under the same eclipse.
              return (
                <span
                  key={key}
                  style={{ display: 'flex', flexDirection: 'column', gap: pip * 1.1, margin: `0 ${f1(fs * 0.06)}px` }}
                >
                  {[0, 1].map((k) => (
                    <span
                      key={k}
                      style={{
                        position: 'relative',
                        width: pip,
                        height: pip,
                        borderRadius: '50%',
                        overflow: 'hidden',
                        background: m.hollow ? 'transparent' : state,
                        boxShadow: `inset 0 0 0 ${m.hollow ? 2 : 1}px ${state}`,
                      }}
                    >
                      {!m.hollow && (
                        <span
                          style={{
                            position: 'absolute',
                            left: 1,
                            top: 1,
                            width: pip - 2,
                            height: pip - 2,
                            borderRadius: '50%',
                            background: light ? '#262C3F' : '#080A14',
                            transform: `translateX(${f1(-q * pip * 1.05)}px)`,
                          }}
                        />
                      )}
                    </span>
                  ))}
                </span>
              );
            })}
          </span>
          <span
            className={L}
            style={{ maxWidth: 158, fontSize: lmin(13), lineHeight: 1.25, color: light ? '#D5DBEA' : '#B9C2D6' }}
          >
            {phrases.map((p, i) => (
              <Fragment key={p}>
                {i > 0 && ' '}
                <span style={{ whiteSpace: 'nowrap' }}>{i < phrases.length - 1 ? `${p} ·` : p}</span>
              </Fragment>
            ))}
          </span>
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 'inherit',
          boxShadow: `inset 0 0 0 1px ${alpha('#FFFFFF', light ? 0x40 : 0x0a)}`,
        }}
      />
    </div>
  );
}
