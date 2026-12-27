import type { CSSProperties } from 'react';
import { EASE_OUT, moves, Status, Swap, type TPlay } from '../change';
import { SERIF } from '../fonts';
import { D, EndLine, type IDrawProps, L } from '../kit';
import type { TFaceModel, TFaceState } from '../model';

const ONES = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

// Sessions run up to a week, so hours reach three figures.
export const num = (n: number): string =>
  n >= 100
    ? `${ONES[Math.floor(n / 100)] ?? ''} hundred${n % 100 ? ` ${num(n % 100)}` : ''}`
    : n < 20
      ? (ONES[n] ?? '')
      : `${TENS[Math.floor(n / 10)] ?? ''}${n % 10 ? `-${ONES[n % 10] ?? ''}` : ''}`;
const hourWord = (x: number): string => ONES[x % 12 || 12] ?? '';
const cap = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);

// The face's sentence in three parts: the lamp-coloured lead, the rest of the line and the italic second line.
export function sentence(m: TFaceModel): readonly [string, string, string] {
  const { eh, em, h } = m;
  const endW =
    em === 0
      ? `${hourWord(eh)} o'clock`
      : em === 15
        ? `quarter past ${hourWord(eh)}`
        : em === 30
          ? `half past ${hourWord(eh)}`
          : em === 45
            ? `quarter to ${hourWord(eh + 1)}`
            : em < 30
              ? `${num(em)} past ${hourWord(eh)}`
              : `${num(60 - em)} to ${hourWord(eh + 1)}`;
  const remW =
    h > 0
      ? `${num(h)} hour${h > 1 ? 's' : ''}${m.m ? ` ${num(m.m)} min` : ''}`
      : m.m > 0
        ? `${num(m.m)} minute${m.m > 1 ? 's' : ''}`
        : 'less than a minute';
  const tm = Math.round(m.total / 60);
  const th = Math.floor(tm / 60);
  const tmW =
    th > 0
      ? `${num(th)} hour${th > 1 ? 's' : ''}${tm % 60 ? ` ${num(tm % 60)} min` : ''}`
      : `${num(tm)} minute${tm === 1 ? '' : 's'}`;
  // A tab that came back without its lock is not awake and waits for a tap; only the person's own pause says paused.
  const needs = [
    'Not awake,',
    `with ${remW} left.`,
    'The lock let go while this tab was hidden. Tap to resume.',
  ] as const;
  const W: Record<TFaceState, readonly [string, string, string]> = {
    running: [cap(remW), 'left,', `until ${endW}.`],
    fallback: [cap(remW), 'left,', `until ${endW} — via the video fallback.`],
    starting: ['Asking', 'the browser to keep the screen on…', ''],
    paused: ['Paused', `with ${remW} left.`, 'Resume when you are ready.'],
    blocked: ['Not awake.', 'The browser refused the lock.', 'The fix is one tap away.'],
    unsupported: ['Not awake yet.', 'This browser has no wake lock.', 'Tap to use the video fallback.'],
    up: ["Time's up.", '', `Ended at ${endW}.`],
    idle: [`${cap(tmW)},`, "whenever you're ready.", `It would end at ${endW}.`],
  };
  // With no end the clock counts time awake, so nothing is "left" and there is no end time to name.
  const open: Partial<Record<TFaceState, readonly [string, string, string]>> = {
    running: ['Awake for', `${remW},`, 'until you stop it.'],
    fallback: ['Awake for', `${remW},`, 'until you stop it — via the video fallback.'],
    paused: ['Paused', `after ${remW} awake.`, 'Resume when you are ready.'],
    idle: ['No end,', "whenever you're ready.", 'It stays on until you stop it.'],
  };
  if (m.needs) return m.indef ? [needs[0], `after ${remW} awake.`, needs[2]] : needs;
  return (m.indef && open[m.st]) || W[m.st];
}

const W = 304;
// Plex Serif Light averages about half an em a character.
const EM = 0.5;

// Fills lines of up to max characters. A hyphenated number may break after its hyphen, as in print.
const fill = (text: string, max: number): string[] => {
  const lines: string[] = [];
  for (const part of text.match(/[^\s-]+-?\s*/gu) ?? []) {
    const line = lines.at(-1);
    if (line !== undefined && (line + part).trimEnd().length <= max) lines[lines.length - 1] = line + part;
    else lines.push(part);
  }
  return lines.map((line) => line.trimEnd());
};

// The lead in as few lines as keep it large, and the size that sets them.
const setLead = (text: string, tight: boolean): { lines: string[]; fs: number } => {
  for (const [n, cap, least] of [
    [1, 118, 62],
    [2, tight ? 56 : 76, 46],
    [3, 52, 0],
  ] as const) {
    for (let max = 1; max <= text.length; max++) {
      const lines = fill(text, max);
      if (lines.length > n) continue;
      const fs = Math.min(cap, Math.floor(W / (Math.max(...lines.map((line) => line.length)) * EM)));
      if (fs >= least) return { lines, fs };
      break;
    }
  }
  return { lines: [text], fs: 28 };
};

// The number is the headline: its unit, and with no end the words before it, move to the line below.
const headline = (m: TFaceModel): readonly [string, string, string] => {
  const [a, b, c] = sentence(m);
  const [lead, rest] = m.indef && m.awake ? [cap(b), ''] : [a, b];
  const unit = /^(\S+) (minutes?,?)$/u.exec(lead);
  return unit ? [unit[1] ?? lead, `${unit[2] ?? ''} ${rest}`.trim(), c] : [lead, rest, c];
};

// A new word is inked in from just below the line while the old one lifts away.
const ink: TPlay = (now, old, i) => {
  const o = { duration: 900, easing: EASE_OUT, delay: i * 90, fill: 'backwards' as const };
  now.animate(
    [
      { transform: 'translateY(26%)', opacity: 0 },
      { transform: 'translateY(0)', opacity: 1 },
    ],
    o,
  );
  old.animate(
    [
      { transform: 'translateY(0)', opacity: 1 },
      { transform: 'translateY(-14%)', opacity: 0 },
    ],
    { ...o, duration: 480 },
  );
};

// The time left as the headline of a printed page, with the rest of the sentence set small under it.
export default function Words({ m }: IDrawProps) {
  const { t, accent } = m;
  const [lead, b, c] = headline(m);
  const { lines, fs } = setLead(lead, b.length > 24);
  const on = moves(m);
  const line: CSSProperties = { display: 'block', whiteSpace: 'nowrap' };
  const knob: CSSProperties = {
    position: 'absolute',
    left: m.fracPct,
    top: -4,
    width: 10,
    height: 10,
    marginLeft: -5,
    borderRadius: '50%',
  };
  return (
    <div
      style={{
        position: 'absolute',
        left: 28,
        top: 10,
        width: W,
        height: 292,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <Status m={m} style={{ alignSelf: 'flex-start', lineHeight: 1.1, whiteSpace: 'nowrap' }} />
      <div style={{ fontFamily: SERIF, fontWeight: 300 }}>
        <div style={{ fontSize: fs, lineHeight: 0.98, letterSpacing: '-0.045em', marginLeft: fs * -0.03 }}>
          {lines.map((v, i) => (
            <Swap key={i} v={v} on={on} play={ink} i={i} style={line} />
          ))}
        </div>
        {b && (
          <div
            style={{
              marginTop: 8,
              fontSize: b.length > 34 ? 21 : 27,
              lineHeight: 1.15,
              letterSpacing: '-0.015em',
              color: accent,
              textWrap: 'balance',
            }}
          >
            {b}
            <span
              className="afx-blink"
              style={{
                display: 'inline-block',
                width: 2,
                height: 22,
                marginLeft: 6,
                verticalAlign: -3,
                borderRadius: 1,
                background: accent,
                opacity: m.liveOp,
              }}
            />
          </div>
        )}
        {c && (
          <div
            className={L}
            style={{
              marginTop: 6,
              fontStyle: 'italic',
              fontSize: 17,
              lineHeight: 1.25,
              color: t.ink2,
              textWrap: 'pretty',
            }}
          >
            {c}
          </div>
        )}
      </div>
      <div>
        <div style={{ position: 'relative', height: 2, background: m.indef ? accent : t.track }}>
          {!m.indef && (
            <>
              <div
                className="af-tr"
                style={{ position: 'absolute', left: 0, top: 0, height: 2, width: m.fracPct, background: accent }}
              />
              <span
                className="af-tr"
                style={{
                  ...knob,
                  background: m.hollow ? t.ground : accent,
                  boxShadow: `inset 0 0 0 2px ${accent}`,
                }}
              />
            </>
          )}
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: 14,
            marginTop: 10,
            lineHeight: 1.15,
          }}
        >
          <EndLine m={m} px={14} />
          <span
            className={D}
            style={{ flex: 'none', fontSize: 22, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
          >
            {m.digits}
          </span>
        </div>
      </div>
    </div>
  );
}
