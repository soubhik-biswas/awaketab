import { EASE_OUT, fitSize, Reading, Status, type TPlay } from '../change';
import { f1 } from '../geometry';
import { EndLine, type IDrawProps, Svg } from '../kit';

const pop: TPlay = (now, old) => {
  const o = { duration: 380, easing: EASE_OUT };
  now.animate(
    [
      { transform: 'scale(.4)', opacity: 0 },
      { transform: 'scale(1)', opacity: 1 },
    ],
    o,
  );
  old.animate(
    [
      { transform: 'scale(1)', opacity: 1 },
      { transform: 'scale(1.5)', opacity: 0 },
    ],
    o,
  );
};

const RAYS = 40;
const CX = 180;
const CY = 150;
// Every other ray is long; together they stand on an ellipse around the figures.
const RAY = Array.from({ length: RAYS }, (_, i) => {
  const q = ((i / RAYS) * 360 - 90) * (Math.PI / 180);
  const [c, s] = [Math.cos(q), Math.sin(q)];
  const out = i % 2 === 0 ? 1.16 : 1.08;
  return `M${f1(CX + 138 * c)} ${f1(CY + 88 * s)}L${f1(CX + 138 * out * c)} ${f1(CY + 88 * (out + 0.08) * s)}`;
});

// A burst around the reading. Each ray is a fortieth of the session, and every new figure pops into place.
export default function Pop({ m }: IDrawProps) {
  const lit = Math.ceil(m.ringFrac * RAYS);
  return (
    <>
      <Svg>
        {RAY.map((d, i) => (
          <path
            key={i}
            d={d}
            strokeWidth={5}
            strokeLinecap="round"
            style={{ stroke: i < lit ? m.accent : m.t.track, transition: 'stroke .6s ease-out' }}
          />
        ))}
      </Svg>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: CY - 60,
          width: 360,
          height: 120,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        }}
      >
        <Reading
          m={m}
          play={pop}
          style={{ fontSize: fitSize(m.digits, 78, 226), fontWeight: 800, letterSpacing: '-0.04em' }}
        />
        <Status m={m} />
      </div>
      <div style={{ position: 'absolute', left: 0, top: 274, width: 360, textAlign: 'center' }}>
        <EndLine m={m} px={15} />
      </div>
    </>
  );
}
