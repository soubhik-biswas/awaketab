import { atRest, crossFade, EASE_OUT, fitSize, Reading, Status } from '../change';
import { f1 } from '../geometry';
import { EndLine, type IDrawProps, L, mono } from '../kit';

const COLS = 4;
const GROUP = 5;
// Small, fixed offsets, so the strokes look drawn by hand and never shift between renders.
const WOBBLE = [1.4, -0.8, 0.5, -1.6, 0.9, -0.4, 1.1] as const;
const wob = (i: number): number => WOBBLE[i % WOBBLE.length] ?? 0;

// One mark is a minute up to an hour, five minutes up to five hours, then half an hour.
export const tallyUnit = (minutes: number): number => (minutes <= 60 ? 1 : minutes <= 300 ? 5 : 30);

const stroke = (i: number, w: number, h: number): string => {
  const g = Math.floor(i / GROUP);
  const k = i % GROUP;
  const x = (g % COLS) * w;
  const y = Math.floor(g / COLS) * h;
  if (k === 4) return `M${f1(x - 6)} ${f1(y + 33 + wob(i))}L${f1(x + 47)} ${f1(y + 7 + wob(i + 2))}`;
  return `M${f1(x + k * 13 + wob(i))} ${f1(y + 1 + wob(i + 3))}L${f1(x + k * 13 + wob(i + 1))} ${f1(y + 40 + wob(i + 4))}`;
};

// The minutes left counted in fives; each one that passes is rubbed out and leaves a faint trace.
export default function Tally({ m }: IDrawProps) {
  const rest = atRest(m);
  const whole = Math.ceil((m.indef ? m.r : Math.max(m.total, m.r)) / 60);
  const unit = tallyUnit(whole);
  const all = Math.min(60, Math.ceil(whole / unit));
  const lit = rest ? 0 : Math.min(all, Math.ceil(m.r / 60 / unit));
  const groups = Math.ceil(all / GROUP);
  const rows = Math.ceil(groups / COLS);
  const w = 78;
  const h = 53;
  const left = (360 - (Math.min(COLS, groups) - 1) * w - 40) / 2;
  const top = 46 + (3 - rows) * (h / 2);
  return (
    <>
      <Status m={m} style={{ position: 'absolute', left: 0, top: 12, width: 360 }} />
      <svg
        style={{ position: 'absolute', left: 0, top: 0 }}
        width={360}
        height={310}
        viewBox="0 0 360 310"
        aria-hidden="true"
      >
        <g transform={`translate(${f1(left)} ${f1(top)})`} fill="none" strokeWidth={5} strokeLinecap="round">
          {Array.from({ length: all }, (_, i) => {
            const d = stroke(i, w, h);
            return (
              <g key={i}>
                <path d={d} style={{ stroke: m.t.track }} />
                <path
                  d={d}
                  style={{
                    stroke: i % GROUP === 4 ? m.accent : m.t.ink,
                    opacity: i < lit ? 1 : 0,
                    transition: `opacity .9s ${EASE_OUT}`,
                  }}
                />
              </g>
            );
          })}
        </g>
      </svg>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 212,
          width: 360,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <Reading
          m={m}
          play={crossFade}
          style={{ fontSize: fitSize(m.digits, 48), fontWeight: 700, letterSpacing: '-0.03em' }}
        />
        {unit > 1 && (
          <span className={L} style={{ ...mono(12, '.06em', m.t.ink2), whiteSpace: 'nowrap' }}>
            1 MARK = {unit} MIN
          </span>
        )}
        <EndLine m={m} px={15} />
      </div>
    </>
  );
}
