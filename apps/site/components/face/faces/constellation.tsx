import { useId } from 'react';
import { BLACK, CARD_SHADOW, fxInk, fxInk2, NAVY, type TThemed } from '../art';
import { crossFade, fitSize, Reading, Status } from '../change';
import { alpha, f1 } from '../geometry';
import { card, D, EndLine, type IDrawProps, L, lmin, MONO, PLATE } from '../kit';

interface IChart {
  sky: (acc: string) => string;
  major: string;
  minor: string;
  field: string;
  dim: string;
  // The band of the Milky Way behind the figure.
  band: string;
}

// A printed star atlas on porcelain paper by day; a dark-sky chart whose stars glow at night.
const ART: TThemed<IChart> = {
  light: {
    sky: () =>
      'radial-gradient(110% 80% at 16% 0%, #FFFFFF 0%, transparent 58%), linear-gradient(168deg, #F9F9F6 0%, #EEEEE9 100%)',
    major: 'rgba(29,95,184,.2)',
    minor: 'rgba(29,95,184,.085)',
    field: '#4B5165',
    dim: '#A3A9BA',
    band: 'linear-gradient(90deg, transparent, rgba(29,95,184,.09) 30%, rgba(109,74,208,.09) 66%, transparent)',
  },
  dark: {
    sky: (acc) =>
      `radial-gradient(80% 60% at 74% 22%, rgba(159,123,255,.1), transparent 62%), radial-gradient(70% 55% at 16% 84%, color-mix(in srgb, ${acc} 7%, transparent), transparent 66%), radial-gradient(130% 100% at 50% 0%, #0B1024 0%, #02030A 72%)`,
    major: 'rgba(124,187,255,.15)',
    minor: 'rgba(124,187,255,.065)',
    field: '#C5CEE0',
    dim: '#3A425A',
    band: 'linear-gradient(90deg, transparent, rgba(150,176,255,.17) 30%, rgba(208,170,255,.17) 64%, transparent)',
  },
  oled: {
    sky: () => '#000000',
    major: 'rgba(124,187,255,.12)',
    minor: 'rgba(124,187,255,.05)',
    field: '#AEB8CC',
    dim: '#2E3448',
    band: 'linear-gradient(90deg, transparent, rgba(150,176,255,.1) 30%, rgba(208,170,255,.1) 64%, transparent)',
  },
};
const INK = '#0B1020';

// One star per thirtieth of the session, from the serpent's head to its tail; the third value is its magnitude.
const CHAIN = [
  [33.5, 151.3, 2.1],
  [51.2, 160.3, 3.4],
  [67.4, 161.4, 4.2],
  [77.9, 165.4, 1.6],
  [98.8, 162.1, 3.8],
  [110.3, 156.1, 2.9],
  [120.2, 144.5, 4.5],
  [134.2, 130.5, 3.1],
  [144.9, 124.1, 0.9],
  [147.3, 106.9, 3.6],
  [136.1, 93.2, 4.4],
  [134.3, 80.6, 2.5],
  [148.9, 74.9, 3.9],
  [160.7, 65, 1.9],
  [175.2, 64.6, 4.1],
  [190.9, 78.8, 3.3],
  [202, 84.4, 2.7],
  [211.5, 96.3, 4.6],
  [213.7, 115.4, 1.2],
  [214.5, 128.5, 3.5],
  [231.6, 137.4, 4],
  [247.5, 143.8, 2.3],
  [256.3, 147.7, 3.7],
  [276.3, 142.4, 4.3],
  [287.3, 132.7, 1.8],
  [290.9, 121.7, 3],
  [299.9, 102.8, 4.4],
  [300.4, 89.1, 2.6],
  [283.3, 83.1, 3.8],
  [268.9, 71.5, 1.4],
] as const;
const CS = CHAIN.length;
// Atlas sizing: each magnitude brighter adds one step of disc, so brightness reads on the eye's log scale.
const disc = (mag: number): number => 1.8 + (5 - mag) * 1.1;

// The serpent itself: the chain rounded into a curve, STEP points to a star, each with its normal and half width.
const STEP = 5;
const star = (i: number): readonly [number, number] => {
  const p = CHAIN[Math.min(CS - 1, Math.max(0, i))];
  return p ? [p[0], p[1]] : [0, 0];
};
const spline = (a: number, b: number, c: number, d: number, t: number): number =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
const SPINE = Array.from({ length: (CS - 1) * STEP + 1 }, (_, n) => {
  const i = Math.min(CS - 2, Math.floor(n / STEP));
  const t = n / STEP - i;
  const [a, b, c, d] = [star(i - 1), star(i), star(i + 1), star(i + 2)];
  return [spline(a[0], b[0], c[0], d[0], t), spline(a[1], b[1], c[1], d[1], t)] as const;
});
const LAST = SPINE.length - 1;
const girth = (n: number): number => {
  const s = n / LAST;
  return s < 0.05 ? 5 + 26 * s : 6.3 * (1 - (s - 0.05) / 0.95) ** 0.6 + 0.6;
};
const flank = (n: number, k: number): string => {
  const p = SPINE[n];
  const a = SPINE[Math.max(0, n - 1)];
  const b = SPINE[Math.min(LAST, n + 1)];
  if (!p || !a || !b) return '';
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const w = k * girth(n);
  return `${f1(p[0] - ((b[1] - a[1]) / len) * w)} ${f1(p[1] + ((b[0] - a[0]) / len) * w)}`;
};
const SNOUT = '25 147';
// The body from the snout to the given star, closed round the tail end.
const bodyTo = (stars: number): string => {
  const n = (stars - 1) * STEP;
  if (n < 1) return '';
  const idx = Array.from({ length: n + 1 }, (_, i) => i);
  const back = Array.from(idx).reverse();
  return `M${SNOUT}L${idx.map((i) => flank(i, 1)).join('L')}L${back.map((i) => flank(i, -1)).join('L')}Z`;
};
// Engraved scales: short strokes across the back.
const scalesTo = (stars: number): string =>
  Array.from({ length: Math.max(0, stars - 1) * STEP }, (_, i) =>
    i > 4 && i % 2 ? `M${flank(i, 0.75)}L${flank(i + 1, 0)}L${flank(i, -0.75)}` : '',
  ).join('');
const BODY = bodyTo(CS);
const TONGUE = 'M26.5 147.4L19 143.2M19 143.2L14.6 142.8M19 143.2L16.6 139.4';

const halton = (i: number, b: number): number => {
  let f = 1;
  let r = 0;
  for (let n = i; n > 0; n = Math.floor(n / b)) {
    f /= b;
    r += f * (n % b);
  }
  return r;
};
const dotPath = (x: number, y: number, r: number): string =>
  `M${f1(x - r)} ${f1(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
// Faint background stars, spread evenly and kept clear of the chain.
const FIELD = Array.from(
  { length: 52 },
  (_, i) => [16 + 300 * halton(i + 1, 2), 50 + 152 * halton(i + 1, 3), i] as const,
)
  .filter(([x, y]) => CHAIN.every(([a, b]) => Math.hypot(a - x, b - y) > 9))
  .reduce(
    (acc, [x, y, i]) => {
      if (halton(i + 1, 5) < 0.3) acc.bright += dotPath(x, y, 0.95);
      else acc.faint += dotPath(x, y, 0.6);
      return acc;
    },
    { bright: '', faint: '' },
  );

// An equidistant conic projection: parallels are arcs about a pole above the chart, meridians run out from it.
const POLE_X = 166;
const POLE_Y = -520;
const parallel = (rr: number): string => {
  const y = f1(POLE_Y + Math.sqrt(rr * rr - 176 * 176));
  return `M-10 ${y}A${rr} ${rr} 0 0 0 342 ${y}`;
};
const meridian = (deg: number): string => {
  const q = (deg * Math.PI) / 180;
  const [s, c] = [Math.sin(q), Math.cos(q)];
  return `M${f1(POLE_X + 480 * s)} ${f1(POLE_Y + 480 * c)}L${f1(POLE_X + 840 * s)} ${f1(POLE_Y + 840 * c)}`;
};
const grid = (major: boolean): string =>
  Array.from({ length: 10 }, (_, j) => j + 1)
    .filter((j) => (j % 2 === 0) === major)
    .map((j) => parallel(520 + 28 * j))
    .join('') +
  Array.from({ length: 17 }, (_, n) => n - 8)
    .filter((n) => (n % 3 === 0) === major)
    .map((n) => meridian(n * 2))
    .join('');
const MAJOR = grid(true);
const MINOR = grid(false);
const ECLIPTIC = 'M-10 206C90 120 220 30 342 58';
const GRID_MASK = 'linear-gradient(180deg, transparent 0 8%, #000 20% 58%, transparent 74%)';

// The whole figure sits a little above where the chain is plotted, which leaves the foot of the chart to the time.
const LIFT = 9;

// A sky serpent drawn star by star, as in an old atlas. Each star is a share of the time left, and it fades tail first.
export default function Constellation({ m }: IDrawProps) {
  const id = `af-cn${useId().replace(/[^a-zA-Z0-9_-]/gu, '')}`;
  const light = !m.night;
  const a = ART[m.theme];
  const acc = m.accent;
  const lit = Math.round((m.indef ? 1 : m.ringFrac) * CS);
  // A small tile scales the sky down; stars and lines grow so the figure still reads at that size.
  const k = Math.min(3, Math.max(1, 200 / m.size));
  const stars = CHAIN.map(([x, y, mag], i) => ({ x, y, d: disc(mag) * k, bright: mag < 2, on: i < lit }));
  // Lines stop short of each star, as an atlas draws them.
  let litPath = '';
  let pastPath = '';
  for (let i = 1; i < CS; i++) {
    const p = stars[i - 1];
    const q = stars[i];
    if (!p || !q) continue;
    const len = Math.hypot(q.x - p.x, q.y - p.y);
    const gp = p.d / 2 + 1.6 * k;
    const gq = q.d / 2 + 1.6 * k;
    if (len <= gp + gq + 1) continue;
    const ux = (q.x - p.x) / len;
    const uy = (q.y - p.y) / len;
    const s = `M${f1(p.x + ux * gp)} ${f1(p.y + uy * gp)}L${f1(q.x - ux * gq)} ${f1(q.y - uy * gq)}`;
    if (q.on) litPath += s;
    else pastPath += s;
  }
  const now = lit > 0 ? stars[lit - 1] : undefined;
  const ring = now ? now.d + 10 * k : 0;
  const body = bodyTo(lit);
  const spike = now ? 9 + now.d : 0;
  return (
    <div
      className={PLATE}
      style={card(m, {
        background: a.sky(acc),
        boxShadow: `${CARD_SHADOW[m.theme]}, inset 0 0 70px ${light ? NAVY(0.05) : BLACK(0.55)}`,
      })}
    >
      <div
        className={D}
        style={{
          position: 'absolute',
          left: -60,
          top: 66,
          width: 452,
          height: 74,
          borderRadius: '50%',
          transform: 'rotate(-17deg)',
          filter: 'blur(16px)',
          background: a.band,
        }}
      />
      <div
        style={{ position: 'absolute', left: 0, top: 0, width: 332, height: 282, transform: `translateY(${-LIFT}px)` }}
      >
        <svg
          className={D}
          style={{ position: 'absolute', left: 0, top: 0, WebkitMaskImage: GRID_MASK, maskImage: GRID_MASK }}
          width="332"
          height="282"
          viewBox="0 0 332 282"
          aria-hidden="true"
        >
          <path d={MINOR} fill="none" strokeWidth=".6" style={{ stroke: a.minor }} />
          <path d={MAJOR} fill="none" strokeWidth=".8" style={{ stroke: a.major }} />
          <path
            d={ECLIPTIC}
            fill="none"
            strokeWidth=".8"
            strokeDasharray="3 4"
            opacity=".3"
            style={{ stroke: m.tone.violet }}
          />
          <path d={FIELD.faint} opacity=".35" style={{ fill: a.field }} />
          <path d={FIELD.bright} opacity=".6" style={{ fill: a.field }} />
        </svg>
        <svg
          style={{ position: 'absolute', left: 0, top: 0 }}
          width="332"
          height="282"
          viewBox="0 0 332 282"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={id} gradientUnits="userSpaceOnUse" cx="34" cy="150" r="290">
              <stop offset="0" style={{ stopColor: acc, stopOpacity: light ? 0.3 : 0.42 }} />
              <stop offset="1" style={{ stopColor: m.multi ? m.mc2 : acc, stopOpacity: light ? 0.16 : 0.2 }} />
            </radialGradient>
          </defs>
          <g className={D} fill="none" strokeLinejoin="round" strokeLinecap="round">
            <path d={BODY} strokeWidth=".7" style={{ stroke: a.dim, opacity: 0.8 }} />
            {body && (
              <>
                {!light && <path d={body} style={{ fill: alpha(acc, 0x59), filter: 'blur(9px)' }} />}
                <path
                  d={body}
                  fill={`url(#${id})`}
                  strokeWidth=".9"
                  style={{ stroke: alpha(acc, light ? 0xb3 : 0x99) }}
                />
                <path d={scalesTo(lit)} strokeWidth=".6" style={{ stroke: alpha(acc, light ? 0x80 : 0x66) }} />
              </>
            )}
            <path d={TONGUE} strokeWidth="1" style={{ stroke: lit > 0 ? acc : a.dim }} />
          </g>
          <path
            d={pastPath}
            fill="none"
            strokeWidth={f1(k)}
            strokeDasharray={`${f1(2 * k)} ${f1(3 * k)}`}
            style={{ stroke: a.dim }}
          />
          <path
            d={litPath}
            fill="none"
            strokeWidth={f1(1.2 * k)}
            strokeLinecap="round"
            opacity={light ? 0.85 : 0.7}
            style={{ stroke: acc }}
          />
        </svg>
        {!light &&
          stars.map(({ x, y, d, bright, on }, i) => {
            if (!on || !bright) return null;
            const s = d * 4.4;
            return (
              <span
                key={`g${String(i)}`}
                className={`afx-twinkle ${D}`}
                data-delay={((i * 0.7) % 3.6).toFixed(1)}
                style={{
                  position: 'absolute',
                  left: `${f1(x - s / 2)}px`,
                  top: `${f1(y - s / 2)}px`,
                  width: s,
                  height: s,
                  borderRadius: '50%',
                  opacity: 0.7,
                  background: `radial-gradient(circle closest-side, color-mix(in srgb, ${acc} 32%, transparent), transparent)`,
                }}
              />
            );
          })}
        {stars.map(({ x, y, d, on }, i) => {
          // Lit stars glow from a white core at night and print as solid ink by day; spent stars stay as faint marks.
          const s = on ? (light ? d : d * 2) : light ? Math.max(2.4 * k, d * 0.75) : Math.max(1.6 * k, d * 0.55);
          return (
            <span
              key={i}
              style={{
                position: 'absolute',
                left: `${f1(x - s / 2)}px`,
                top: `${f1(y - s / 2)}px`,
                width: s,
                height: s,
                borderRadius: '50%',
                background: on
                  ? light
                    ? INK
                    : `radial-gradient(circle closest-side, #FFFFFF 0 40%, color-mix(in srgb, ${acc} 70%, #FFFFFF) 50%, color-mix(in srgb, ${acc} 30%, transparent) 70%, transparent)`
                  : light
                    ? 'transparent'
                    : a.dim,
                border: !on && light ? `1px solid ${a.dim}` : undefined,
              }}
            />
          );
        })}
        {now && (
          <>
            {!light && (
              <span
                className={`afx-twinkle ${D}`}
                style={{
                  position: 'absolute',
                  left: `${f1(now.x - spike)}px`,
                  top: `${f1(now.y - spike)}px`,
                  width: 2 * spike,
                  height: 2 * spike,
                  background:
                    'radial-gradient(50% 1px at 50% 50%, #FFFFFF, transparent), radial-gradient(1px 50% at 50% 50%, #FFFFFF, transparent)',
                }}
              />
            )}
            <span
              style={{
                position: 'absolute',
                left: `${f1(now.x - ring / 2)}px`,
                top: `${f1(now.y - ring / 2)}px`,
                width: ring,
                height: ring,
                borderRadius: '50%',
                border: `1px solid ${acc}`,
                opacity: 0.85,
              }}
            />
            <span
              className="afx-pulse"
              style={{
                position: 'absolute',
                left: `${f1(now.x - ring / 2)}px`,
                top: `${f1(now.y - ring / 2)}px`,
                width: ring,
                height: ring,
                borderRadius: '50%',
                border: `1.5px solid ${acc}`,
                opacity: m.haloOp,
              }}
            />
          </>
        )}
      </div>
      <Status m={m} style={{ position: 'absolute', left: 28, top: 22, justifyContent: 'flex-start' }} />
      {!m.indef && (
        <span
          className={L}
          style={{
            position: 'absolute',
            right: 28,
            top: 22,
            fontFamily: MONO,
            fontSize: lmin(12),
            color: fxInk2(light),
            whiteSpace: 'nowrap',
          }}
        >
          ★ {lit}/{CS}
        </span>
      )}
      <div
        style={{
          position: 'absolute',
          left: 26,
          bottom: 20,
          width: 284,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: 4,
          color: fxInk(light),
        }}
      >
        <Reading
          m={m}
          play={crossFade}
          style={{
            fontFamily: MONO,
            fontSize: fitSize(m.digits, 62, 276, 0.66),
            fontWeight: 400,
            letterSpacing: '-0.07em',
          }}
        />
        <EndLine m={m} px={14} style={{ color: fxInk2(light), marginLeft: 2 }} />
      </div>
    </div>
  );
}
