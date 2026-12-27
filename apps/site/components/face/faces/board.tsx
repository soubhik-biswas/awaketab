'use client';

import { type CSSProperties, useLayoutEffect, useRef } from 'react';
import { BLACK, CARD_SHADOW, NAVY, SNOW, WHITE } from '../art';
import { moves, Status, useWas } from '../change';
import { DISPLAY, EndLine, type IDrawProps, L, mono, PLATE } from '../kit';
import type { TFaceState, TFaceTheme } from '../model';

interface IArt {
  housing: string;
  lab: string;
  ink: string;
  // The two halves of a tile, each shaded top to bottom.
  top: readonly [string, string];
  bottom: readonly [string, string];
  tile: string;
  split: string;
  lip: string;
  pin: string;
  rail: string;
  railShade: string;
}

// An enamel board with porcelain tiles by day, a station board at night, black housing in OLED.
const NIGHT: IArt = {
  housing: `linear-gradient(180deg, ${WHITE(0.035)}, ${WHITE(0)} 40%), #0B0F18`,
  lab: '#8E99AE',
  ink: SNOW,
  top: ['#252D3F', '#1B2233'],
  bottom: ['#141A28', '#10151F'],
  tile: `0 1px 0 ${WHITE(0.04)}, 0 2px 3px ${BLACK(0.45)}, inset 0 1px 0 ${WHITE(0.06)}`,
  split: BLACK(0.8),
  lip: WHITE(0.07),
  pin: BLACK(0.7),
  rail: '#1C2436',
  railShade: `inset 0 1px 2px ${BLACK(0.5)}`,
};
const ART: Readonly<Record<TFaceTheme, IArt>> = {
  light: {
    housing: 'linear-gradient(180deg, #FFFFFF, #F2F3F8)',
    lab: '#5C6275',
    ink: '#0B1020',
    top: ['#FAFBFD', '#EFF1F6'],
    bottom: ['#E8EBF1', '#E1E4EB'],
    tile: `0 1px 0 #FFFFFF, 0 1px 2px ${NAVY(0.12)}, inset 0 0 0 1px ${NAVY(0.05)}`,
    split: NAVY(0.24),
    lip: WHITE(0.9),
    pin: NAVY(0.22),
    rail: '#E3E6EE',
    railShade: `inset 0 1px 1px ${NAVY(0.14)}`,
  },
  dark: NIGHT,
  oled: {
    ...NIGHT,
    housing: '#000000',
    top: ['#171C29', '#11151F'],
    bottom: ['#0C1018', '#090C12'],
    tile: `0 0 0 1px ${WHITE(0.03)}, inset 0 1px 0 ${WHITE(0.05)}`,
    rail: '#131826',
  },
};

// The STATE row: AWAKE only while the screen is held, PAUSED only when the person paused.
const WORD: Readonly<Record<TFaceState, string>> = {
  idle: 'READY',
  starting: 'START',
  running: 'AWAKE',
  fallback: 'VIDEO',
  paused: 'PAUSED',
  blocked: 'BLOCKED',
  unsupported: 'NOLOCK',
  up: 'ENDED',
};
// A hidden tab let the lock go: not awake until a tap, with the clock still counting.
const NEEDS_WORD = 'NOTAWAKE';

// Inside the housing's 16 px margins: one row of large tiles over two rows of eight.
const W = 300;
const GAP = 4;
const MARK = 14;
const CELLS = 8;
const CELL_W = 34;
const CELL_H = 42;
const HINGE = 6;
// Half of a tile's turn: the old top flap falls to the hinge, then the new bottom flap falls from it.
const FALL_MS = 170;
// The next tile lets go a moment after the one before it, so a new reading runs along the row.
const STEP_MS = 45;

interface ITile {
  a: IArt;
  ch: string;
  w: number;
  h: number;
  fs: number;
  color: string;
  on: boolean;
  i: number;
}

// A split-flap tile. At rest only the full tile shows; the three layers over it appear while it turns.
function Tile({ a, ch, w, h, fs, color, on, i }: ITile) {
  const was = useWas(ch);
  const last = useRef(ch);
  const rest = useRef<HTMLSpanElement>(null);
  const top = useRef<HTMLSpanElement>(null);
  const bottom = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (last.current === ch) return;
    last.current = ch;
    const r = rest.current;
    const t = top.current;
    const b = bottom.current;
    if (!on || !r || !t || !b || document.hidden || typeof r.animate !== 'function') return;
    for (const el of [r, t, b]) for (const x of el.getAnimations()) x.cancel();
    const delay = i * STEP_MS;
    const shown = [{ opacity: 1 }, { opacity: 1 }];
    // The old tile stays whole until its flap lets go.
    r.animate(shown, { duration: delay + FALL_MS * 2 });
    t.animate(
      [
        { transform: 'rotateX(0deg)', opacity: 1 },
        { transform: 'rotateX(-90deg)', opacity: 1 },
      ],
      { duration: FALL_MS, delay, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'backwards' },
    );
    b.animate(
      [
        { transform: 'rotateX(90deg)', opacity: 1 },
        { transform: 'rotateX(0deg)', opacity: 1 },
      ],
      { duration: FALL_MS, delay: delay + FALL_MS, easing: 'cubic-bezier(.1,.4,.3,1)' },
    );
  }, [ch, on, i]);

  const half = h / 2;
  const upper = `linear-gradient(180deg, ${a.top[0]}, ${a.top[1]})`;
  const lower = `linear-gradient(180deg, ${a.bottom[0]}, ${a.bottom[1]})`;
  // The hinge line with the lower flap's lit lip under it, and the axle pins at both edges.
  const hinge = `linear-gradient(180deg, transparent 2.5px, ${a.split} 2.5px, ${a.split} 3.5px, ${a.lip} 3.5px, ${a.lip} 4.5px, transparent 4.5px), linear-gradient(90deg, ${a.pin} 2px, transparent 2px, transparent ${w - 2}px, ${a.pin} ${w - 2}px)`;
  const flap: CSSProperties = { position: 'absolute', left: 0, width: w, height: half, overflow: 'hidden' };
  const glyph = (text: string, y: number) => (
    <span style={{ position: 'absolute', left: 0, top: y, width: w, height: h }}>{text === ' ' ? '' : text}</span>
  );
  return (
    <span
      style={{
        position: 'relative',
        display: 'block',
        flex: 'none',
        width: w,
        height: h,
        borderRadius: Math.min(8, Math.round(w * 0.12)),
        boxShadow: a.tile,
        color,
        fontFamily: DISPLAY,
        fontStretch: '75%',
        fontSize: fs,
        fontVariantNumeric: 'tabular-nums',
        lineHeight: `${h}px`,
        textAlign: 'center',
        overflow: 'hidden',
        isolation: 'isolate',
        perspective: h * 3,
      }}
    >
      <span style={{ ...flap, top: 0, background: upper }}>{glyph(ch, 0)}</span>
      <span style={{ ...flap, top: half, background: lower }}>{glyph(ch, -half)}</span>
      {on && (
        <>
          <span ref={rest} style={{ ...flap, top: half, background: lower, opacity: 0 }}>
            {glyph(was, -half)}
          </span>
          <span ref={top} style={{ ...flap, top: 0, background: upper, transformOrigin: '50% 100%', opacity: 0 }}>
            {glyph(was, 0)}
          </span>
          <span ref={bottom} style={{ ...flap, top: half, background: lower, transformOrigin: '50% 0', opacity: 0 }}>
            {glyph(ch, -half)}
          </span>
        </>
      )}
      <span
        style={{ position: 'absolute', left: 0, top: half - HINGE / 2, width: w, height: HINGE, background: hinge }}
      />
    </span>
  );
}

interface IRow {
  a: IArt;
  text: string;
  color: string;
  on: boolean;
}

// Every row reads from its first tile, like a station board's columns.
function Row({ a, text, color, on }: IRow) {
  return (
    <div style={{ display: 'flex', gap: GAP, fontWeight: 600 }}>
      {Array.from(text.padEnd(CELLS, ' ').slice(0, CELLS), (ch, i) => (
        <Tile key={i} a={a} ch={ch} w={CELL_W} h={CELL_H} fs={31} color={color} on={on} i={i} />
      ))}
    </div>
  );
}

// A station's split-flap board: the time left in tall tiles over the end time and the state. Every tile that changes
// turns over, one after the other.
export default function Board({ m }: IDrawProps) {
  const a = ART[m.theme];
  const on = moves(m);
  const chars = Array.from(m.digits === '∞' ? '--:--' : m.digits);
  const marks = chars.filter((c) => c === ':').length;
  const n = chars.length - marks;
  const w = Math.floor((W - marks * MARK - (chars.length - 1) * GAP) / n);
  // The dock button keeps only the time left, so its tiles take the height of the rows it drops.
  const h = m.thumb ? 150 : 92;
  const tick = chars.lastIndexOf(':');
  // 12:30 PM is exactly eight tiles; a no-end session has no end time to post.
  const ends = m.indef ? 'NO END' : m.endShort;
  const dot = Math.min(10, Math.round(w * 0.16));
  return (
    <div
      className={PLATE}
      style={{
        position: 'absolute',
        left: 14,
        top: 17,
        width: 332,
        height: 276,
        borderRadius: 22,
        background: a.housing,
        boxShadow: CARD_SHADOW[m.theme],
        padding: '14px 16px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: m.thumb ? 'center' : 'space-between',
      }}
    >
      {!m.thumb && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Status m={m} />
          <span className={L} style={mono(12, '.08em', a.lab)}>
            {m.nowShort}
          </span>
        </div>
      )}
      <div style={{ display: 'flex', gap: GAP, justifyContent: 'space-between', fontWeight: 700 }}>
        {chars.map((ch, i) => {
          const key = chars.length - i;
          if (ch !== ':')
            return (
              <Tile
                key={key}
                a={a}
                ch={ch}
                w={w}
                h={h}
                fs={Math.min(Math.round(h * 1.04), Math.floor(w * 1.62))}
                color={a.ink}
                on={on}
                // The seconds turn first and the change runs back towards the hours.
                i={chars.length - 1 - i}
              />
            );
          return (
            <span
              key={key}
              className={i === tick ? 'afx-blink' : undefined}
              style={{
                width: MARK,
                height: h,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: Math.round(h * 0.2),
              }}
            >
              {[0, 1].map((k) => (
                <span
                  key={k}
                  style={{
                    width: dot,
                    height: dot,
                    borderRadius: '50%',
                    background: m.hollow ? 'transparent' : m.accent,
                    boxShadow: `inset 0 0 0 2px ${m.accent}`,
                  }}
                />
              ))}
            </span>
          );
        })}
      </div>
      {!m.thumb && (
        <>
          <Row a={a} text={ends} color={a.ink} on={on} />
          <Row a={a} text={m.needs ? NEEDS_WORD : WORD[m.st]} color={m.accent} on={on} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <EndLine m={m} px={14} style={{ whiteSpace: 'nowrap' }} />
            <div
              style={{
                flex: 1,
                minWidth: 40,
                height: 6,
                borderRadius: 3,
                background: a.rail,
                boxShadow: a.railShade,
                overflow: 'hidden',
              }}
            >
              <div
                className="af-tr"
                style={{
                  height: 6,
                  width: m.indef ? '100%' : m.fracPct,
                  borderRadius: 3,
                  background: m.accent,
                }}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
