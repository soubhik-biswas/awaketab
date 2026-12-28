import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';

// Adaptive Cards take PNG pictures only, and a widget cannot draw. So the light, the running line and the signs are
// drawn here once per build, for every tenth of a session and both system themes.
const THEMES = {
  light: {
    wall: '#C2C9D4',
    wallHi: '#D5DAE2',
    sun: '#FDFAF2',
    sheet: '#F7F8F9',
    ink2: '#39414E',
    edge: '#5F6978',
    awake: '#117A3B',
    paused: '#8A5A00',
    blocked: '#C21D3E',
  },
  dark: {
    wall: '#12161D',
    wallHi: '#1A1F28',
    sun: '#3A4659',
    sheet: '#1B212A',
    ink2: '#B7C0CD',
    edge: '#8993A2',
    awake: '#3DF58E',
    paused: '#FFC53D',
    blocked: '#FF6B81',
  },
};
const SHAPES = { wide: [342, 170], tall: [300, 304] };
// The light is soft, so one point per pixel is enough; lines and signs are drawn twice as large and smoothed.
const SOFT = { scale: 1, samples: 1 };
const SHARP = { scale: 2, samples: 3 };
const TENTHS = Array.from({ length: 11 }, (_, i) => i);
const LEAN = Math.tan((9 * Math.PI) / 180);

const rgb = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};
const mod = (v, n) => ((v % n) + n) % n;

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

// `paint(x, y)` gives red, green, blue (0 to 255) and alpha (0 to 1) for a point in CSS pixels.
function png(w, h, { scale, samples }, paint) {
  const cols = w * scale;
  const rows = h * scale;
  const stride = cols * 4;
  const raw = Buffer.alloc((stride + 1) * rows);
  for (let j = 0; j < rows; j += 1) {
    const at = j * (stride + 1);
    raw[at] = 1;
    let before = [0, 0, 0, 0];
    for (let i = 0; i < cols; i += 1) {
      const sum = [0, 0, 0, 0];
      for (let n = 0; n < samples * samples; n += 1) {
        const x = (i + ((n % samples) + 0.5) / samples) / scale;
        const y = (j + (Math.floor(n / samples) + 0.5) / samples) / scale;
        const [r, g, b, a] = paint(x, y);
        sum[0] += r * a;
        sum[1] += g * a;
        sum[2] += b * a;
        sum[3] += a;
      }
      const a = sum[3];
      const px = a > 0 ? [sum[0] / a, sum[1] / a, sum[2] / a, (a * 255) / (samples * samples)] : [0, 0, 0, 0];
      const now = px.map((v) => Math.round(v));
      now.forEach((v, c) => {
        raw[at + 1 + i * 4 + c] = (v - before[c]) & 255;
      });
      before = now;
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(cols, 0);
  head.writeUInt32BE(rows, 4);
  head.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// The same window as .window-light in app/globals.css, for a widget-sized wall.
function light([w, h], theme, { p, slat, glow }) {
  const [wall, wallHi, sun] = [theme.wall, theme.wallHi, theme.sun].map(rgb);
  const pane = 100;
  const bar = 8;
  const soft = 2;
  const blind = 20;
  const cross = 0.035 * Math.max(0, (slat - 0.6) * 2.5);
  const length = w * 0.985 + h * 0.174;
  return png(w, h, SOFT, (x, y) => {
    const room = mix(wall, wallHi, clamp(((x - w / 2) * 0.985 + (y - h / 2) * 0.174) / length + 0.5));
    const lx = x - p * w + LEAN * (y - h / 2);
    const m = mod(lx, pane + bar);
    const inside = lx < 0 ? lx : m < pane ? Math.min(m, pane - m) : -Math.min(m - pane, pane + bar - m);
    const down = y + h * 0.05;
    const across = down / (h * 1.1);
    const open = (across < 0.44 || across >= 0.44 + cross) && mod(down, blind) < blind * slat;
    const lit = open ? smooth((inside + soft) / (2 * soft)) * glow : 0;
    return [...mix(room, sun, lit), 1];
  });
}

function line(theme, state, v) {
  const [track, colour, middle] = [theme.ink2, theme[state], theme.sheet].map(rgb);
  const w = 318;
  const from = 10 + v * (w - 20);
  return png(w, 20, SHARP, (x, y) => {
    const ring = Math.hypot(x - from, y - 10);
    if (ring <= 5) return [...middle, 1];
    if (ring <= 10) return [...colour, 1];
    const bar = x >= from && Math.hypot(Math.max(0, x - (w - 5)), y - 10) <= 5;
    if (bar && (state === 'awake' || mod(x - from, 22) < 14)) return [...colour, 1];
    return Math.abs(y - 10) <= 1 ? [...track, 1] : [0, 0, 0, 0];
  });
}

// An SVG arc as short straight steps.
function arc([x1, y1], [r0, , , large, sweep, x2, y2]) {
  const half = Math.hypot(x2 - x1, y2 - y1) / 2;
  if (half === 0) return [];
  const r = Math.max(r0, half);
  const side = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, r * r - half * half));
  const cx = (x1 + x2) / 2 - (side * (y2 - y1)) / (2 * half);
  const cy = (y1 + y2) / 2 + (side * (x2 - x1)) / (2 * half);
  const start = Math.atan2(y1 - cy, x1 - cx);
  let turn = Math.atan2(y2 - cy, x2 - cx) - start;
  if (sweep && turn < 0) turn += 2 * Math.PI;
  if (!sweep && turn > 0) turn -= 2 * Math.PI;
  const steps = Math.max(2, Math.ceil(Math.abs(turn) * 8));
  return Array.from({ length: steps }, (_, i) => {
    const a = start + (turn * (i + 1)) / steps;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

const TAKES = { M: 2, L: 2, H: 1, V: 1, A: 7 };

// Reads the few path commands the signs use (M L H V A Z, round arcs only) into lines of points.
function lines(d) {
  const out = [];
  let at = [0, 0];
  for (const [, letter, rest] of d.matchAll(/([a-z])([^a-z]*)/giu)) {
    const kind = letter.toUpperCase();
    const own = letter !== kind;
    if (kind === 'Z') {
      const cur = out.at(-1);
      cur.push(cur[0]);
      at = cur[0];
      continue;
    }
    const nums = (rest.match(/-?(?:\d*\.\d+|\d+)/gu) ?? []).map(Number);
    for (let i = 0; i < nums.length; i += TAKES[kind]) {
      const n = nums.slice(i, i + TAKES[kind]);
      const [ox, oy] = own ? at : [0, 0];
      const to = kind === 'H' ? [ox + n[0], at[1]] : kind === 'V' ? [at[0], oy + n[0]] : [ox + n.at(-2), oy + n.at(-1)];
      if (kind === 'M' && i === 0) out.push([to]);
      else if (kind === 'A') out.at(-1).push(...arc(at, [...n.slice(0, 5), ...to]));
      else out.at(-1).push(to);
      at = to;
    }
  }
  return out;
}

const pairs = (l) => l.slice(1).map((b, i) => [l[i], b]);

function within(segments, x, y) {
  let odd = false;
  for (const [[ax, ay], [bx, by]] of segments) {
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
  }
  return odd;
}

function near(segments, x, y, reach) {
  return segments.some(([[ax, ay], [bx, by]]) => {
    const dx = bx - ax;
    const dy = by - ay;
    const size = dx * dx + dy * dy;
    const t = size === 0 ? 0 : clamp(((x - ax) * dx + (y - ay) * dy) / size);
    return Math.hypot(x - ax - t * dx, y - ay - t * dy) <= reach;
  });
}

const circle = (r) => `M${12 - r} 12A${r} ${r} 0 0 1 ${12 + r} 12A${r} ${r} 0 0 1 ${12 - r} 12Z`;

// The shapes of components/daylight/sign.tsx, back to front.
const SIGNS = {
  ready: [{ d: circle(8), colour: 'edge', stroke: 2.75 }],
  awake: [
    { d: circle(10.4), colour: 'awake', stroke: 1.6, alpha: 0.55 },
    { d: circle(7), colour: 'awake', fill: true },
  ],
  video: [
    {
      d: 'M6 5H18A3.5 3.5 0 0 1 21.5 8.5V15.5A3.5 3.5 0 0 1 18 19H6A3.5 3.5 0 0 1 2.5 15.5V8.5A3.5 3.5 0 0 1 6 5Z',
      colour: 'awake',
      fill: true,
    },
    { d: 'M10 9l5 3-5 3z', colour: 'wallHi', fill: true, stroke: 1 },
  ],
  paused: [{ d: 'M8 5v14M16 5v14', colour: 'paused', stroke: 4.5 }],
  tap: [
    {
      d: 'M21 13v2a7 7 0 0 1-7 7h-1.5a7 7 0 0 1-5.2-2.3L3.6 15.4a1.8 1.8 0 0 1 2.7-2.4L8.2 15V4.6a1.9 1.9 0 0 1 3.8 0V11l6.6 1.1A2.6 2.6 0 0 1 21 14.6z',
      colour: 'paused',
      fill: true,
      stroke: 1.6,
    },
  ],
  blocked: [
    { d: 'M8 2.5h8L21.5 8v8L16 21.5H8L2.5 16V8z', colour: 'blocked', fill: true },
    { d: 'M8.8 8.8l6.4 6.4M15.2 8.8l-6.4 6.4', colour: 'wallHi', stroke: 2.75 },
  ],
  ended: [
    {
      d: 'M20.5 14.2A8.6 8.6 0 1 1 9.8 3.5a6.8 6.8 0 0 0 10.7 10.7z',
      colour: 'edge',
      fill: true,
      stroke: 1.6,
    },
  ],
};

function sign(theme, shapes) {
  const drawn = shapes
    .map((s) => ({ ...s, rgb: rgb(theme[s.colour]), segments: lines(s.d).flatMap(pairs) }))
    .toReversed();
  return png(40, 40, SHARP, (px, py) => {
    const x = (px * 24) / 40;
    const y = (py * 24) / 40;
    const hit = drawn.find(
      (s) => (s.fill && within(s.segments, x, y)) || (s.stroke && near(s.segments, x, y, s.stroke / 2)),
    );
    return hit ? [...hit.rgb, hit.alpha ?? 1] : [0, 0, 0, 0];
  });
}

export function drawWidgetPictures(dir) {
  mkdirSync(dir, { recursive: true });
  const save = (name, bytes) => writeFileSync(join(dir, `${name}.png`), bytes);
  const lights = {
    ready: { p: 0.5, slat: 0.2, glow: 0.85 },
    none: { p: 0, slat: 1, glow: 0 },
    'awake-open': { p: -0.12, slat: 1, glow: 0.93 },
    'paused-open': { p: -0.12, slat: 0.5, glow: 0.8 },
  };
  for (const n of TENTHS) {
    lights[`awake-${n}`] = { p: n / 10, slat: 1, glow: 0.93 };
    lights[`paused-${n}`] = { p: n / 10, slat: 0.5, glow: 0.8 };
  }
  for (const [look, theme] of Object.entries(THEMES)) {
    for (const [name, o] of Object.entries(lights)) {
      for (const [shape, size] of Object.entries(SHAPES)) save(`light-${name}-${shape}-${look}`, light(size, theme, o));
    }
    for (const n of TENTHS) {
      save(`line-awake-${n}-${look}`, line(theme, 'awake', n / 10));
      save(`line-paused-${n}-${look}`, line(theme, 'paused', n / 10));
    }
    for (const [name, shapes] of Object.entries(SIGNS)) save(`sign-${name}-${look}`, sign(theme, shapes));
  }
}
