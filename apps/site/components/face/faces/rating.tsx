import { fitSize, pushUp, Reading, Status } from '../change';
import { f1, P } from '../geometry';
import { column, EndLine, type IDrawProps } from '../kit';

const STAR = `${Array.from({ length: 10 }, (_, i) => {
  const [x, y] = P(i % 2 === 0 ? 25 : 11.5, i * 36, 28, 29);
  return `${i === 0 ? 'M' : 'L'}${f1(x)} ${f1(y)}`;
}).join('')}Z`;
const W = 296;

function Row({ fill, stroke }: { fill: string; stroke: string }) {
  return (
    <svg style={{ display: 'block' }} width={W} height={56} viewBox={`0 0 ${W} 56`} aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <path
          key={i}
          d={STAR}
          transform={`translate(${i * 60} 0)`}
          strokeWidth={3}
          strokeLinejoin="round"
          style={{ fill, stroke }}
        />
      ))}
    </svg>
  );
}

// Five stars at the start and none at the end; the last lit star empties a little with every second.
export default function Rating({ m }: IDrawProps) {
  // Each star is 56 wide with 4 between, so the light crosses the drawn stars at an even pace.
  const n = (m.indef ? 1 : m.ringFrac) * 5;
  const px = Math.floor(n) * 60 + (n % 1) * 56;
  return (
    <div style={column(20)}>
      <Status m={m} />
      <Reading
        m={m}
        play={pushUp}
        clip
        mark={m.t.ink2}
        style={{ fontSize: fitSize(m.digits, 96), fontWeight: 800, letterSpacing: '-0.04em' }}
      />
      <div style={{ position: 'relative', width: W, height: 56 }}>
        <Row fill={m.t.track} stroke={m.t.track} />
        <div
          className="af-tr"
          style={{ position: 'absolute', left: 0, top: 0, width: Math.min(W, px), height: 56, overflow: 'hidden' }}
        >
          <Row fill={m.accent} stroke={m.accent} />
        </div>
      </div>
      <EndLine m={m} px={15} />
    </div>
  );
}
