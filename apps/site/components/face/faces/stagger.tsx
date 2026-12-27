import { EASE_OUT, fitSize, Reading, Status, type TPlay } from '../change';
import { alpha } from '../geometry';
import { EndLine, type IDrawProps } from '../kit';

const rise: TPlay = (now, old, i) => {
  const o: KeyframeAnimationOptions = { duration: 460, delay: i * 70, easing: EASE_OUT, fill: 'backwards' };
  now.animate(
    [
      { transform: 'translateY(55%)', opacity: 0 },
      { transform: 'none', opacity: 1 },
    ],
    o,
  );
  old.animate(
    [
      { transform: 'none', opacity: 1 },
      { transform: 'translateY(-55%)', opacity: 0 },
    ],
    { ...o, duration: 260 },
  );
};

// The time comes down a flight of steps, and figures that change together arrive one after another.
export default function Stagger({ m }: IDrawProps) {
  const n = m.digits.length;
  const fs = fitSize(m.digits, 96, 296);
  const step = Math.min(15, 72 / n);
  return (
    <>
      <Status m={m} style={{ position: 'absolute', left: 0, top: 34, width: 360 }} />
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 88,
          width: 360,
          height: 150,
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
        }}
      >
        <Reading
          m={m}
          play={rise}
          style={{ fontSize: fs, fontWeight: 700, letterSpacing: '-0.03em' }}
          cell={(i) => ({
            position: 'relative',
            top: Math.round(i * step + (120 - fs - n * step) / 2),
            paddingBottom: 10,
            borderBottom: `4px solid ${/\d/u.test(m.digits[i] ?? '') ? m.accent : alpha(m.accent, 0x4d)}`,
          })}
        />
      </div>
      <div style={{ position: 'absolute', left: 0, top: 262, width: 360, textAlign: 'center' }}>
        <EndLine m={m} px={15} />
      </div>
    </>
  );
}
