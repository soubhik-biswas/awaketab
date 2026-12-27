import { crossFade, Reading } from '../change';
import { alpha, CX, CY, f1 } from '../geometry';
import { column, EndLine, type IDrawProps, Kicker, MONO } from '../kit';

const N = 31;
const PITCH = 8;
const BAR = 5;
const RIM = 138;
// Half the height of the quiet band across the middle, where the time is set.
const GAP = 58;

// How loud each bar is, shaped like speech; the dial's round edge sets the most it can reach.
const BARS = Array.from({ length: N }, (_, i) => {
  const dx = (i - (N - 1) / 2) * PITCH;
  const room = Math.sqrt(RIM ** 2 - dx ** 2) - GAP;
  const loud = 0.34 + 0.66 * Math.abs(Math.sin(i * 0.83 + 0.6) * Math.cos(i * 0.29 + 5.9));
  return { x: CX + dx - BAR / 2, room: Math.round(room), h: Math.max(BAR + 1, Math.round(room * loud)) };
});

// A porthole filled with sound, parted by the time: the bars to come stand tall and the played ones fall to dots.
export default function Waveform({ m }: IDrawProps) {
  const { t } = m;
  // A session without an end never runs down, so all of it stays lit.
  const lit = m.indef ? N : Math.round(m.ringFrac * N);
  const first = N - lit;
  const c = m.heat(m.frac);
  const marked = !m.indef && m.st !== 'idle';
  // One monospaced figure, tightened by its tracking, takes 0.58 em at most.
  const fs = Math.min(66, Math.floor(232 / (m.digits.length * 0.58)));
  return (
    <>
      {BARS.flatMap((b, i) =>
        ([-1, 1] as const).map((side) => {
          const on = i >= first;
          const now = on && marked && i === first;
          const h = !on ? BAR : now ? b.room : side < 0 ? b.h : Math.max(BAR, Math.round(b.h * 0.72));
          const ink = now ? t.ink : c;
          // The lower half is the quieter reflection.
          const foot = now ? ink : alpha(ink, side < 0 ? 0x8c : 0x33);
          return (
            <span
              key={`${i}:${side}`}
              className={on && !now ? 'afx-bar' : undefined}
              data-delay={on && !now ? (-(i % 9) * 0.14).toFixed(2) : undefined}
              style={{
                position: 'absolute',
                left: `${f1(b.x)}px`,
                top: side < 0 ? CY - GAP - h : CY + GAP,
                width: BAR,
                height: h,
                borderRadius: BAR / 2,
                transformOrigin: side < 0 ? '50% 100%' : '50% 0%',
                ...(!on
                  ? { background: alpha(t.ink2, 0x59) }
                  : m.hollow
                    ? { boxShadow: `inset 0 0 0 1.5px ${ink}` }
                    : { background: `linear-gradient(${side < 0 ? 0 : 180}deg, ${ink}, ${foot})` }),
              }}
            />
          );
        }),
      )}
      <div style={column(3)}>
        <Kicker m={m} style={{ lineHeight: 1.2 }} />
        <Reading
          m={m}
          play={crossFade}
          mark={c}
          style={{
            fontFamily: MONO,
            fontSize: fs,
            fontWeight: 500,
            letterSpacing: '-0.05em',
            color: m.st === 'up' ? t.ink2 : t.ink,
          }}
        />
        <EndLine m={m} px={14} style={{ maxWidth: 240, textAlign: 'center', lineHeight: 1.15 }} />
      </div>
    </>
  );
}
