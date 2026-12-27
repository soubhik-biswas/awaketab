import { BLACK, HOUSING, NAVY, themed, type TThemed, WHITE } from '../art';
import { atRest, crossFade, EASE_OUT, fitSize, Reading, Status } from '../change';
import { EndLine, type IDrawProps, PLATE } from '../kit';

const BEADS = 9;
const BEAD = 20;
const ROW = 34;
const W = 268;

const BEAD_INK: TThemed<string> = { light: '#2A3145', dark: '#C9D1E0', oled: '#AEB7C8' };
const ROD: TThemed<string> = {
  light: 'linear-gradient(180deg, #F2F3F7, #A7AEBE)',
  dark: 'linear-gradient(180deg, #6C7486, #2A2E39)',
  oled: 'linear-gradient(180deg, #434957, #1A1D25)',
};

// Four rods, one figure each: the beads pushed to the right are the count.
export default function Abacus({ m }: IDrawProps) {
  const four = atRest(m) ? [0, 0, 0, 0] : m.four;
  return (
    <>
      <Status m={m} style={{ position: 'absolute', left: 0, top: 10, width: 360 }} />
      <div
        className={PLATE}
        style={{
          position: 'absolute',
          left: 24,
          top: 40,
          width: 312,
          height: 166,
          borderRadius: 24,
          ...themed(m.theme, HOUSING),
        }}
      >
        {four.map((d, row) => (
          <div
            key={row}
            // A wider gap parts the minutes from the seconds.
            style={{
              position: 'absolute',
              left: 22,
              top: 11 + row * (ROW + 1) + (row > 1 ? 6 : 0),
              width: W,
              height: ROW,
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: -12,
                right: -12,
                top: ROW / 2 - 2,
                height: 4,
                borderRadius: 2,
                background: ROD[m.theme],
              }}
            />
            {Array.from({ length: BEADS }, (_, i) => {
              const counted = i >= BEADS - d;
              const ground = row > 1 ? m.accent : BEAD_INK[m.theme];
              return (
                <span
                  key={i}
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 2,
                    width: BEAD - 1,
                    height: ROW - 4,
                    borderRadius: 9,
                    background: `linear-gradient(180deg, ${WHITE(0.34)}, transparent 45%, ${BLACK(0.2)}), ${ground}`,
                    boxShadow: m.night ? undefined : `0 2px 4px ${NAVY(0.16)}`,
                    opacity: counted ? 1 : 0.26,
                    transform: `translateX(${counted ? W - (BEADS - i) * BEAD : i * BEAD}px)`,
                    transition: `transform .7s ${EASE_OUT}, opacity .7s ease-out`,
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 0, top: 220, width: 360 }}>
        <Reading
          m={m}
          play={crossFade}
          style={{ fontSize: fitSize(m.digits, 46), fontWeight: 700, letterSpacing: '-0.03em' }}
        />
      </div>
      <div style={{ position: 'absolute', left: 0, top: 276, width: 360, textAlign: 'center' }}>
        <EndLine m={m} px={15} />
      </div>
    </>
  );
}
