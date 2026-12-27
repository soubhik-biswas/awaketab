'use client';

import { type CSSProperties, useLayoutEffect, useRef } from 'react';
import { BLACK, HOUSING, NAVY, onAccent, themed, type TThemed, WELL, WHITE } from '../art';
import { atRest, EASE_OUT, moves, Status } from '../change';
import { EndLine, type IDrawProps, PLATE } from '../kit';

const WELL_W = 324;
const WELL_H = 196;
const PAD = 7;
const H = WELL_H - 2 * PAD;
// Each drum is a real cylinder as tall as its window, so its figures foreshorten as they turn away.
const R = H / 2;
const COLON = 14;
const GAP = 4;

const DRUM: TThemed<string> = {
  light: '#FBFBFD',
  dark: '#262A35',
  oled: '#12141A',
};
// Light falls on the front of the cylinder and dies away toward its top and bottom.
const TURN: TThemed<string> = {
  light: `linear-gradient(180deg, ${NAVY(0.42)} 0%, ${NAVY(0.12)} 20%, ${WHITE(0.35)} 40%, transparent 56%, ${NAVY(0.14)} 80%, ${NAVY(0.46)} 100%)`,
  dark: `linear-gradient(180deg, ${BLACK(0.94)} 0%, ${BLACK(0.52)} 18%, ${WHITE(0.09)} 41%, transparent 58%, ${BLACK(0.55)} 82%, ${BLACK(0.96)} 100%)`,
  oled: `linear-gradient(180deg, #000000 0%, ${BLACK(0.6)} 20%, ${WHITE(0.05)} 42%, transparent 58%, ${BLACK(0.62)} 80%, #000000 100%)`,
};
const DRUM_EDGE: TThemed<string> = {
  light: `inset 1px 0 0 ${NAVY(0.1)}, inset -1px 0 0 ${NAVY(0.1)}`,
  dark: `inset 1px 0 0 ${WHITE(0.07)}, inset -1px 0 0 ${BLACK(0.5)}`,
  oled: 'inset 0 0 0 1px #1A1E28',
};
const RIM: TThemed<string> = {
  light: `inset 0 3px 8px ${NAVY(0.24)}, inset 0 0 0 1px ${NAVY(0.14)}`,
  dark: `inset 0 4px 10px ${BLACK(0.75)}, inset 0 0 0 1px ${BLACK(0.8)}`,
  oled: 'inset 0 0 0 1px #1A2236',
};

// Which way a change turns the drum: one step goes that way, and a bigger jump goes down as the figure grows.
const turnFrom = (was: number, d: number, mod: number): 1 | -1 => {
  if ((was - 1 + mod) % mod === d) return -1;
  if ((was + 1) % mod === d) return 1;
  return d > was ? 1 : -1;
};

interface IDrum {
  m: IDrawProps['m'];
  d: number;
  mod: number;
  x: number;
  w: number;
  fs: number;
  last: boolean;
}

// The figure above is the one just gone and the one below is next; a change turns the cylinder by one figure.
function Drum({ m, d, mod, x, w, fs, last }: IDrum) {
  const strip = useRef<HTMLDivElement>(null);
  const prev = useRef(d);
  const on = moves(m);
  const step = Math.round((fs * 0.84 * 180) / (R * Math.PI));

  useLayoutEffect(() => {
    const was = prev.current;
    prev.current = d;
    const el = strip.current;
    if (!on || !el || was === d || document.hidden || typeof el.animate !== 'function') return;
    for (const a of el.getAnimations()) a.cancel();
    const from = turnFrom(was, d, mod) * step;
    el.animate(
      [{ transform: `translateZ(${-R}px) rotateX(${from}deg)` }, { transform: `translateZ(${-R}px) rotateX(0deg)` }],
      { duration: 640, easing: EASE_OUT },
    );
  }, [d, mod, on, step]);

  // An odometer's last wheel is the coloured one: solid while awake, coloured figures only when it is not.
  const solid = last && !m.hollow && m.theme !== 'oled';
  const reach = Math.ceil(90 / step);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: PAD,
        width: w,
        height: H,
        borderRadius: 7,
        background: solid ? m.accent : DRUM[m.theme],
        color: solid ? onAccent(m.night) : last ? m.accent : m.t.cardInk,
        overflow: 'hidden',
        perspective: 640,
      }}
    >
      <div
        ref={strip}
        style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `translateZ(${-R}px)` }}
      >
        {Array.from({ length: reach * 2 + 1 }, (_, i) => i - reach).map((r) => (
          <span
            key={r}
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: w,
              height: H,
              lineHeight: `${H}px`,
              textAlign: 'center',
              fontSize: fs,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              fontVariantNumeric: 'tabular-nums',
              backfaceVisibility: 'hidden',
              transform: `rotateX(${-r * step}deg) translateZ(${R}px)`,
            }}
          >
            {(((d - r) % mod) + mod) % mod}
          </span>
        ))}
      </div>
      <div style={{ position: 'absolute', inset: 0, background: TURN[m.theme], boxShadow: DRUM_EDGE[m.theme] }} />
    </div>
  );
}

interface ICell {
  key: number;
  colon: boolean;
  d: number;
  x: number;
  mod: number;
}

// The drums share the well's width whatever the reading's length.
const layout = (text: string): { cells: ICell[]; w: number } => {
  const chars = Array.from(text);
  const colons = chars.filter((c) => c === ':').length;
  const n = chars.length - colons;
  const gaps = (chars.length - 1) * GAP;
  const w = Math.floor((WELL_W - 2 * PAD - colons * COLON - gaps) / n);
  let x = (WELL_W - (n * w + colons * COLON + gaps)) / 2;
  let place = n;
  const cells: ICell[] = [];
  chars.forEach((ch, i) => {
    const colon = ch === ':';
    if (!colon) place -= 1;
    // Counted from the right, the tens of seconds and of minutes stop at five.
    const mod = place === 1 || place === 3 ? 6 : 10;
    cells.push({ key: chars.length - i, colon, d: colon ? 0 : Number(ch), x, mod });
    x += (colon ? COLON : w) + GAP;
  });
  return { cells, w };
};

// Heavy odometer drums turning in a recessed well, the last one in the state colour.
export default function Rolling({ m }: IDrawProps) {
  const { accent, theme } = m;
  // A no-end session counts up, so before it starts its drums rest on zero instead of on a length it does not have.
  const { cells, w } = layout(atRest(m) ? '00:00' : m.digits);
  const fs = Math.min(92, Math.round(w * 1.3));
  const dot: CSSProperties = {
    position: 'absolute',
    left: COLON / 2 - 4,
    width: 8,
    height: 8,
    borderRadius: '50%',
    background: accent,
  };
  const mid = WELL_H / 2;
  return (
    <>
      <Status m={m} style={{ position: 'absolute', left: 0, top: 14, width: 360, height: 24 }} />
      <div
        className={PLATE}
        style={{
          position: 'absolute',
          left: 9,
          top: 46,
          width: WELL_W + 18,
          height: WELL_H + 18,
          borderRadius: 30,
          ...themed(theme, HOUSING),
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 9,
            top: 9,
            width: WELL_W,
            height: WELL_H,
            borderRadius: 21,
            overflow: 'hidden',
            isolation: 'isolate',
            ...themed(theme, WELL),
          }}
        >
          {cells.map((c, i) =>
            c.colon ? (
              <span
                key={c.key}
                className="afx-blink"
                style={{ position: 'absolute', left: c.x, top: 0, width: COLON, height: WELL_H }}
              >
                <span style={{ ...dot, top: mid - 21 }} />
                <span style={{ ...dot, top: mid + 13 }} />
              </span>
            ) : (
              <Drum key={c.key} m={m} d={c.d} mod={c.mod} x={c.x} w={w} fs={fs} last={i === cells.length - 1} />
            ),
          )}
          <svg
            style={{ position: 'absolute', left: 0, top: 0 }}
            width={WELL_W}
            height={WELL_H}
            viewBox={`0 0 ${WELL_W} ${WELL_H}`}
            aria-hidden="true"
          >
            <path d={`M0 ${mid - 7}l7 7l-7 7Z M${WELL_W} ${mid - 7}l-7 7l7 7Z`} style={{ fill: accent }} />
          </svg>
          <div style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', boxShadow: RIM[theme] }} />
        </div>
      </div>
      <div style={{ position: 'absolute', left: 0, top: 274, width: 360, textAlign: 'center' }}>
        <EndLine m={m} px={15} />
      </div>
    </>
  );
}
