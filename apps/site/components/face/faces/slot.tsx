import type { CSSProperties } from 'react';
import { BLACK, HOUSING, NAVY, themed, type TThemed, WELL, WHITE } from '../art';
import { atRest, EASE_OUT, moves, Reel, Status } from '../change';
import { alpha } from '../geometry';
import { EndLine, type IDrawProps, PLATE } from '../kit';

const REEL: TThemed<string> = {
  light: 'linear-gradient(180deg, #D5D8E1 0%, #FFFFFF 34%, #FFFFFF 66%, #D5D8E1 100%)',
  dark: 'linear-gradient(180deg, #090A0E 0%, #262A35 34%, #262A35 66%, #090A0E 100%)',
  oled: 'linear-gradient(180deg, #000000 0%, #15181F 34%, #15181F 66%, #000000 100%)',
};
const METAL: TThemed<string> = {
  light: 'linear-gradient(90deg, #B9BFCD, #F4F5F9 45%, #A8AFBF)',
  dark: 'linear-gradient(90deg, #3A3F4D, #8B93A5 45%, #2B2F3A)',
  oled: 'linear-gradient(90deg, #23262F, #5C6373 45%, #1A1D25)',
};
const RIM: TThemed<string> = {
  light: `inset 0 3px 7px ${NAVY(0.22)}, inset 0 0 0 1px ${NAVY(0.12)}`,
  dark: `inset 0 4px 9px ${BLACK(0.75)}, inset 0 0 0 1px ${BLACK(0.8)}`,
  oled: 'inset 0 0 0 1px #1A2236',
};

const W = 60;
const H = 116;
const X = [8, 70, 144, 206] as const;

// Four reels behind one payline. The seconds step; when a minute goes the minute reels take a whole turn and the
// lever dips with them.
export default function Slot({ m }: IDrawProps) {
  const on = moves(m);
  const four = atRest(m) ? [0, 0, 0, 0] : m.four;
  const mods = m.h > 0 ? [10, 10, 6, 10] : [6, 10, 6, 10];
  const metal = METAL[m.theme];
  const dot: CSSProperties = {
    position: 'absolute',
    left: 134,
    width: 6,
    height: 6,
    borderRadius: '50%',
    background: m.accent,
  };
  const arrow: CSSProperties = { position: 'absolute', top: H / 2 - 6, width: 0, height: 0 };
  // Seconds past the half minute raise the lever again.
  const down = m.live && m.s > 57;
  return (
    <>
      <Status m={m} style={{ position: 'absolute', left: 0, top: 30, width: 360 }} />
      <div style={{ position: 'absolute', left: 314, top: 88, width: 26, height: 130 }}>
        <div
          style={{ position: 'absolute', left: 0, top: 58, width: 22, height: 26, borderRadius: 6, background: metal }}
        />
        <div
          style={{
            position: 'absolute',
            left: 9,
            top: 0,
            width: 8,
            height: 72,
            transformOrigin: '50% 100%',
            transform: down ? 'scaleY(.45)' : 'none',
            transition: `transform .7s ${EASE_OUT}`,
          }}
        >
          <div style={{ position: 'absolute', inset: 0, borderRadius: 4, background: metal }} />
        </div>
        <div
          style={{
            position: 'absolute',
            left: 2,
            top: -10,
            width: 22,
            height: 22,
            borderRadius: '50%',
            background: `radial-gradient(circle at 34% 28%, ${WHITE(0.7)}, transparent 42%), ${m.accent}`,
            transform: down ? 'translateY(40px)' : 'none',
            transition: `transform .7s ${EASE_OUT}`,
          }}
        />
      </div>
      <div
        className={PLATE}
        style={{
          position: 'absolute',
          left: 20,
          top: 70,
          width: 298,
          height: 156,
          borderRadius: 30,
          ...themed(m.theme, HOUSING),
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 12,
            top: 20,
            width: 274,
            height: H,
            borderRadius: 16,
            overflow: 'hidden',
            isolation: 'isolate',
            fontWeight: 700,
            letterSpacing: '-0.03em',
            fontVariantNumeric: 'tabular-nums',
            color: m.t.cardInk,
            ...themed(m.theme, WELL),
          }}
        >
          {four.map((d, i) => (
            <Reel
              key={i}
              d={d}
              mod={mods[i] ?? 10}
              on={on}
              w={W}
              h={H}
              pitch={84}
              fs={64}
              ms={i < 2 ? 1100 + i * 260 : 560}
              turn={i < 2}
              style={{ position: 'absolute', left: X[i] ?? 0, top: 0, background: REEL[m.theme] }}
            />
          ))}
          <span className="afx-blink" style={{ position: 'absolute', inset: 0 }}>
            <span style={{ ...dot, top: H / 2 - 14 }} />
            <span style={{ ...dot, top: H / 2 + 8 }} />
          </span>
          <div
            style={{
              position: 'absolute',
              inset: '26px 0',
              borderTop: `1px solid ${alpha(m.accent, 0x99)}`,
              borderBottom: `1px solid ${alpha(m.accent, 0x99)}`,
            }}
          />
          <span
            style={{
              ...arrow,
              left: 0,
              borderTop: '6px solid transparent',
              borderBottom: '6px solid transparent',
              borderLeft: `8px solid ${m.accent}`,
            }}
          />
          <span
            style={{
              ...arrow,
              right: 0,
              borderTop: '6px solid transparent',
              borderBottom: '6px solid transparent',
              borderRight: `8px solid ${m.accent}`,
            }}
          />
          <div style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', boxShadow: RIM[m.theme] }} />
        </div>
      </div>
      <div style={{ position: 'absolute', left: 0, top: 248, width: 360, textAlign: 'center' }}>
        <EndLine m={m} px={15} />
      </div>
    </>
  );
}
