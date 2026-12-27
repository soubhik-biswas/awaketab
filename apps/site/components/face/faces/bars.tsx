import type { CSSProperties } from 'react';
import { fitSize, pushUp, Reading, Status } from '../change';
import { alpha } from '../geometry';
import { EndLine, type IDrawProps, L, mono } from '../kit';

const NBR = 32;
const PITCH = 10;
const BW = 3.6;
const X0 = 20;
const ROW = NBR * PITCH;
const MID = 142;
const NOW_H = 224;
const HEIGHTS = Array.from({ length: NBR }, (_, i) =>
  Math.round(162 + 34 * Math.sin(i * 0.41 + 0.6) + 16 * Math.sin(i * 1.13)),
);
// The figures are cut into slats on half the pitch of the bars, so every second slat stands on a bar.
const SLATS = `repeating-linear-gradient(90deg, #000 0 ${BW}px, transparent ${BW}px ${PITCH / 2}px)`;

// The session is a field of tall bars and the time is cut from the same bars, standing in front of them.
export default function Bars({ m }: IDrawProps) {
  const { t, accent } = m;
  const idle = m.st === 'idle';
  const up = m.st === 'up';
  // With no end every bar is awake and the newest, on the right, is now.
  const nowBar = m.indef ? NBR - 1 : Math.min(NBR - 1, Math.floor((1 - m.frac) * NBR));
  const from = m.indef ? (idle ? '' : m.t12(m.nowSec - m.r)) : m.startShort;
  const hc = m.heat(m.frac);
  // Bars shine at both tips and fall quiet across the middle, where the figures stand.
  const tips = (c: string, mid: number): string =>
    `linear-gradient(180deg, ${c} 0%, ${alpha(c, mid)} 30%, ${alpha(c, mid)} 70%, ${c} 100%)`;
  const lit = tips(hc, m.night ? 0x24 : 0x2b);
  const gone = tips(alpha(t.ink2, m.night ? 0x4d : 0x59), 0x12);
  const bar = (i: number, h: number): CSSProperties => {
    const spent = up || (!idle && !m.indef && i < nowBar);
    const cur = !idle && !up && i === nowBar;
    const hgt = cur ? NOW_H : h;
    return {
      position: 'absolute',
      left: X0 + i * PITCH,
      top: MID - hgt / 2,
      width: BW,
      height: hgt,
      borderRadius: BW / 2,
      background: spent ? gone : cur ? tips(hc, 0x59) : lit,
    };
  };
  const nowX = X0 + nowBar * PITCH + BW / 2;
  return (
    <>
      {HEIGHTS.map((h, i) => (
        <span key={i} className={i === nowBar && m.live ? 'afx-breath' : undefined} style={bar(i, h)} />
      ))}
      {!idle &&
        !up &&
        [MID - NOW_H / 2 - 5, MID + NOW_H / 2 - 5].map((y) => (
          <span
            key={y}
            style={{
              position: 'absolute',
              left: nowX - 5,
              top: y,
              width: 10,
              height: 10,
              borderRadius: '50%',
              // Paused, blocked or unsupported, the ends of the bar for now are rings: it holds its place only.
              background: m.hollow ? t.ground : hc,
              boxShadow: `inset 0 0 0 2px ${m.hollow ? accent : hc}`,
            }}
          />
        ))}
      <div
        style={{
          position: 'absolute',
          left: X0,
          top: MID - 64,
          width: ROW,
          height: 128,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          // Too fine to print at the size of the dock button.
          maskImage: m.thumb ? undefined : SLATS,
          WebkitMaskImage: m.thumb ? undefined : SLATS,
        }}
      >
        <Reading
          m={m}
          play={pushUp}
          clip
          mark="currentColor"
          style={{ fontSize: fitSize(m.digits, 122, 324), fontWeight: 800, letterSpacing: '-0.045em' }}
        />
      </div>
      <Status
        m={m}
        style={{ position: 'absolute', left: 0, top: 4, width: 360, lineHeight: 1.1, whiteSpace: 'nowrap' }}
      />
      <div
        style={{
          position: 'absolute',
          left: X0,
          top: 266,
          width: ROW,
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: from ? 'space-between' : 'center',
          gap: 14,
        }}
      >
        {from && (
          <span
            className={L}
            style={{ ...mono(12, '.02em', t.ink2), flex: 'none', fontVariantNumeric: 'tabular-nums' }}
          >
            {from}
          </span>
        )}
        <EndLine
          m={m}
          px={14}
          style={{ lineHeight: 1.15, textAlign: from ? 'right' : 'center', color: t.ink, fontWeight: 500 }}
        />
      </div>
    </>
  );
}
