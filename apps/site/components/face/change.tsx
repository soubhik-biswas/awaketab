'use client';

import { type CSSProperties, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { pad } from './geometry';
import { type IDrawProps, Kicker, L } from './kit';
import type { TFaceModel } from './model';

export const EASE_OUT = 'cubic-bezier(.2,.8,.2,1)';

// The dock button is too small to show a digit change, so only larger faces play one.
export const moves = (m: TFaceModel): boolean => !m.still && !m.thumb;

// A no-end session that has not started: it has neither a length nor a count to show.
export const atRest = (m: TFaceModel): boolean => m.indef && m.st === 'idle';

// The reading in two parts, minutes (with hours before them) and seconds; a no-end session at rest has no length.
export const parts = (m: TFaceModel): { a: string; b: string } =>
  atRest(m) ? { a: '∞', b: '' } : { a: m.h > 0 ? `${m.h}:${pad(m.m)}` : pad(m.m), b: pad(m.s) };

// The minute reading n minutes away from this one: a countdown came from the minute above, a no-end count from below.
export const minuteAway = (m: TFaceModel, n: number): string => {
  const min = Math.floor(m.r / 60) + n;
  if (min < 0) return '';
  return min >= 60 ? `${Math.floor(min / 60)}:${pad(min % 60)}` : pad(min);
};

// The largest size, up to max, at which a line of tabular figures stays inside width; em is one figure's advance.
export const fitSize = (text: string, max: number, width = 300, em = 0.63): number => {
  const marks = text.replace(/\d/gu, '').length;
  return Math.min(max, Math.floor(width / ((text.length - marks) * em + marks * em * 0.55)));
};

export function useWas<T extends string | number>(value: T): T {
  const [pair, setPair] = useState({ now: value, was: value });
  if (pair.now === value) return pair.was;
  setPair({ now: value, was: pair.now });
  return pair.now;
}

export type TPlay = (now: HTMLElement, old: HTMLElement, i: number) => void;

export interface ISwap {
  v: string;
  on: boolean;
  play: TPlay;
  i?: number;
  clip?: boolean;
  render?: (v: string) => ReactNode;
  style?: CSSProperties | undefined;
}

// A value that keeps the one it replaced under it, unseen, so a change can move both. The clip leaves room at the
// sides, because tight tracking lets a figure reach past its own box.
export function Swap({ v, on, play, i = 0, clip = false, render = (x) => x, style }: ISwap) {
  const was = useWas(v);
  const now = useRef<HTMLSpanElement>(null);
  const old = useRef<HTMLSpanElement>(null);
  const last = useRef(v);

  useLayoutEffect(() => {
    if (last.current === v) return;
    last.current = v;
    const a = now.current;
    const b = old.current;
    if (!on || !a || !b || document.hidden || typeof a.animate !== 'function') return;
    for (const el of [a, b]) for (const x of el.getAnimations()) x.cancel();
    play(a, b, i);
  }, [v, on, play, i]);

  return (
    <span
      style={{
        position: 'relative',
        display: 'inline-block',
        clipPath: clip ? 'inset(0 -.12em)' : undefined,
        ...style,
      }}
    >
      <span ref={now} style={{ display: 'block' }}>
        {render(v)}
      </span>
      {on && (
        <span ref={old} style={{ position: 'absolute', inset: 0, display: 'block', opacity: 0 }}>
          {render(was)}
        </span>
      )}
    </span>
  );
}

interface IReading {
  m: TFaceModel;
  play: TPlay;
  text?: string;
  clip?: boolean;
  style: CSSProperties;
  // Drawn per character, for faces that set each figure on its own step or line.
  cell?: (i: number) => CSSProperties;
  mark?: string;
}

// A line of figures that change one by one. Keys count from the right, so the seconds keep their place when the
// hours drop off.
export function Reading({ m, play, text = m.digits, clip = false, style, cell, mark = m.accent }: IReading) {
  const on = moves(m);
  const chars = Array.from(text);
  const tick = text.lastIndexOf(':');
  return (
    <span
      style={{ display: 'flex', justifyContent: 'center', lineHeight: 1, fontVariantNumeric: 'tabular-nums', ...style }}
    >
      {chars.map((ch, i) => {
        const key = chars.length - i;
        if (/\d/u.test(ch)) return <Swap key={key} v={ch} on={on} play={play} i={i} clip={clip} style={cell?.(i)} />;
        return (
          <span
            key={key}
            className={i === tick ? 'afx-blink' : undefined}
            style={{ color: ch === '∞' ? undefined : mark, ...cell?.(i) }}
          >
            {ch}
          </span>
        );
      })}
    </span>
  );
}

interface IReel {
  d: number;
  mod: number;
  on: boolean;
  w: number;
  // The window's height and the distance between two figures on the strip.
  h: number;
  pitch: number;
  fs: number;
  ms?: number;
  // Runs one whole turn more before it stops.
  turn?: boolean;
  style?: CSSProperties;
}

// A strip of figures behind a window. The next lower figure waits above, so a countdown rolls down.
export function Reel({ d, mod, on, w, h, pitch, fs, ms = 620, turn = false, style }: IReel) {
  const strip = useRef<HTMLSpanElement>(null);
  const last = useRef(d);

  useLayoutEffect(() => {
    const was = last.current;
    last.current = d;
    const el = strip.current;
    if (!on || !el || was === d || document.hidden || typeof el.animate !== 'function') return;
    // A no-end session counts up, one row the other way.
    const up = !turn && (was + 1) % mod === d;
    const steps = up ? -1 : ((was - d + mod) % mod) + (turn ? mod : 0);
    for (const x of el.getAnimations()) x.cancel();
    el.animate([{ transform: `translateY(${-steps * pitch}px)` }, { transform: 'translateY(0)' }], {
      duration: ms,
      easing: EASE_OUT,
    });
  }, [d, mod, on, ms, pitch, turn]);

  const rows = on ? mod * 2 + 1 : 2;
  return (
    <span
      style={{
        position: 'relative',
        display: 'block',
        flex: 'none',
        width: w,
        height: h,
        overflow: 'hidden',
        fontSize: fs,
        ...style,
      }}
    >
      <span ref={strip} style={{ position: 'absolute', left: 0, right: 0, top: (h - pitch) / 2 - pitch }}>
        {Array.from({ length: rows + 1 }, (_, r) => (
          <span key={r} style={{ display: 'block', height: pitch, lineHeight: `${pitch}px`, textAlign: 'center' }}>
            {(d + r - 1 + mod) % mod}
          </span>
        ))}
      </span>
    </span>
  );
}

const COUNT_MS = 900;

// A number that runs up from zero when the face appears and to its new value after a jump; single ticks just step.
export function useCount(value: number, on: boolean): number {
  const [shown, setShown] = useState<number | null>(null);
  const at = useRef(0);

  useEffect(() => {
    const from = at.current;
    const start = performance.now();
    const jump = on && !document.hidden && Math.abs(value - from) > 2;
    let id = 0;
    const step = () => {
      const q = jump ? Math.min(1, (performance.now() - start) / COUNT_MS) : 1;
      at.current = Math.round(from + (value - from) * (1 - (1 - q) ** 3));
      setShown(q < 1 ? at.current : null);
      if (q < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(id);
    };
  }, [value, on]);

  return shown ?? value;
}

// The state word with its lamp: filled while the screen is held, a hollow ring when it is not.
export function Status({ m, tight, style }: IDrawProps & { tight?: boolean; style?: CSSProperties }) {
  const dot: CSSProperties = { position: 'absolute', inset: 0, borderRadius: '50%' };
  return (
    <span className={L} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, ...style }}>
      <span style={{ position: 'relative', width: 8, height: 8, flex: 'none' }}>
        <span className="afx-pulse" style={{ ...dot, background: m.accent, opacity: m.haloOp }} />
        <span
          style={{
            ...dot,
            background: m.hollow ? 'transparent' : m.accent,
            boxShadow: `inset 0 0 0 2px ${m.accent}`,
          }}
        />
      </span>
      <Kicker m={m} {...(tight && { style: { letterSpacing: 0 } })} />
    </span>
  );
}

// The figure leaving goes up and out while the new one comes up from below it.
export const pushUp: TPlay = (now, old) => {
  const o = { duration: 420, easing: EASE_OUT };
  now.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], o);
  old.animate(
    [
      { transform: 'translateY(0)', opacity: 1 },
      { transform: 'translateY(-100%)', opacity: 1 },
    ],
    o,
  );
};

// The quiet change of the faces whose movement is elsewhere.
export const crossFade: TPlay = (now, old) => {
  const o = { duration: 320, easing: EASE_OUT };
  now.animate([{ opacity: 0 }, { opacity: 1 }], o);
  old.animate([{ opacity: 1 }, { opacity: 0 }], o);
};
