import { useId } from 'react';
import { atRest, fitSize, pushUp, Reading, Status } from '../change';
import { f1 } from '../geometry';
import { EndLine, type IDrawProps, L, mono } from '../kit';

const X0 = 26;
const X1 = 334;
const TOP = 92;
const BASE = 236;
const STEPS = 14;

// The session as a burn-down: a solid line from the start to now, a dashed one on to the end.
export default function Sparkline({ m }: IDrawProps) {
  const id = useId();
  const done = atRest(m) ? 0 : m.indef ? 1 : 1 - m.ringFrac;
  const xy = (q: number) => [X0 + q * (X1 - X0), m.indef ? BASE - 24 - q * 96 : TOP + q * (BASE - TOP)] as const;
  const [x, y] = xy(done);
  // Falls in even steps, like the minutes do.
  let d = `M${X0} ${f1(xy(0)[1])}`;
  for (let i = 1; i <= STEPS && i / STEPS <= done; i++) {
    const [px, py] = xy(i / STEPS);
    d += `H${f1(px)}V${f1(py)}`;
  }
  d += `L${f1(x)} ${f1(y)}`;
  const [ex, ey] = xy(1);
  return (
    <>
      <svg
        style={{ position: 'absolute', left: 0, top: 0 }}
        width={360}
        height={310}
        viewBox="0 0 360 310"
        aria-hidden="true"
      >
        <linearGradient id={id} x1="0" y1={TOP} x2="0" y2={BASE} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopOpacity=".32" style={{ stopColor: m.accent }} />
          <stop offset="1" stopOpacity=".04" style={{ stopColor: m.accent }} />
        </linearGradient>
        <path d={`${d}V${BASE}H${X0}Z`} fill={`url(#${id})`} />
        <path d={`M${X0} ${BASE}H${X1}`} strokeWidth={1.5} style={{ stroke: m.t.line }} />
        <path
          d={`M${f1(x)} ${f1(y)}L${f1(ex)} ${f1(ey)}`}
          fill="none"
          strokeWidth={2.5}
          strokeDasharray="2 7"
          strokeLinecap="round"
          style={{ stroke: m.t.ink2 }}
        />
        <path
          d={d}
          fill="none"
          strokeWidth={4}
          strokeLinejoin="round"
          strokeLinecap="round"
          style={{ stroke: m.accent }}
        />
        <circle className="afx-pulse" cx={x} cy={y} r={11} style={{ fill: m.accent, opacity: m.haloOp }} />
        <circle
          cx={x}
          cy={y}
          r={7.5}
          strokeWidth={3}
          style={{ fill: m.hollow ? m.t.ground : m.accent, stroke: m.accent }}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 20,
          width: 274,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 8,
        }}
      >
        <Status m={m} />
        <Reading
          m={m}
          play={pushUp}
          clip
          style={{ fontSize: fitSize(m.digits, 66, 230), fontWeight: 700, letterSpacing: '-0.04em' }}
        />
      </div>
      <div
        className={L}
        style={{ position: 'absolute', left: X0, top: 246, width: X1 - X0, ...mono(12, '.02em', m.t.ink2) }}
      >
        {m.st === 'idle' ? m.nowShort : m.startShort}
      </div>
      <div style={{ position: 'absolute', left: X0, top: 243, width: X1 - X0, textAlign: 'right' }}>
        <EndLine m={m} px={15} />
      </div>
    </>
  );
}
