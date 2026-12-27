'use client';

import { type CSSProperties, useState } from 'react';
import { BLACK, HOUSING, NAVY, themed, type TThemed, WHITE } from '../art';
import { atRest, fitSize, pushUp, Reading, Status } from '../change';
import { D, DISPLAY, EndLine, type IDrawProps, PLATE } from '../kit';
import type { TFaceModel } from '../model';

// One minute is one unit of the blade, marked in quarters.
const PX = 36;
// The case ends at the mouth; the mark standing there is the time left.
const CASE_W = 122;
const CASE_H = 122;
const CASE_X = 12;
const CASE_Y = 154;
const MOUTH = CASE_X + CASE_W;
const BLADE_Y = 194;
const BLADE_H = 62;
// Minutes that fit between the mouth and the edge of the artboard.
const REACH = 7;
// A longer jump is a new session: the blade is set to it instead of running past hundreds of marks.
const MAX_GLIDE = 90;
const COIL = 78;

interface IBlade {
  steel: string;
  edge: string;
  ink: string;
  block: string;
  blockInk: string;
}

const BLADE: TThemed<IBlade> = {
  light: {
    steel: 'linear-gradient(180deg, #E6E0CC 0%, #FFFDF5 26%, #FFFDF5 60%, #E0D9C3 100%)',
    edge: '#C9C1A8',
    ink: '#0B1020',
    block: '#0B1020',
    blockInk: '#FFFDF5',
  },
  dark: {
    steel: 'linear-gradient(180deg, #B4BCCB 0%, #F1F3F8 26%, #E9ECF3 60%, #A9B2C3 100%)',
    edge: '#8A93A6',
    ink: '#0B1020',
    block: '#0B1020',
    blockInk: '#F1F3F8',
  },
  oled: { steel: '#050608', edge: '#2A3142', ink: '#EEF2FA', block: '#EEF2FA', blockInk: '#000000' },
};
const WINDOW: TThemed<CSSProperties> = {
  light: { background: '#D3D7E1', boxShadow: `inset 0 3px 7px ${NAVY(0.24)}, 0 1px 0 #FFFFFF` },
  dark: { background: '#050609', boxShadow: `inset 0 4px 8px ${BLACK(0.8)}, 0 1px 0 ${WHITE(0.08)}` },
  oled: { background: '#000000', boxShadow: 'inset 0 0 0 1px #1F2531' },
};
const WOUND: TThemed<readonly [string, string]> = {
  light: ['#FFFDF5', '#CFC7AE'],
  dark: ['#DDE2EC', '#7D879B'],
  oled: ['#1B202C', '#3A4252'],
};
const HOOK: TThemed<string> = {
  light: 'linear-gradient(90deg, #8D95A6, #E9ECF2 50%, #9AA2B3)',
  dark: 'linear-gradient(90deg, #5A6377, #C6CDDB 50%, #4A5265)',
  oled: 'linear-gradient(90deg, #3A4252, #8B93A5 50%, #2B3140)',
};

// Past an hour the marks start again, and the full hours carry their own.
const mark = (min: number): string =>
  min < 60 ? String(min) : min % 60 === 0 ? `${String(min / 60)}h` : String(min % 60);

// Quarter, half and whole minutes from one box, every tick standing on the blade's top edge.
const ticks = (c: string): CSSProperties => ({
  backgroundImage: [2.5, 1.5, 1].map((w) => `linear-gradient(90deg, ${c} 0 ${w}px, transparent 0)`).join(', '),
  backgroundSize: `${PX}px 19px, ${PX / 2}px 13px, ${PX / 4}px 8px`,
  backgroundRepeat: 'repeat-x',
});

// The strip is coloured by the stretch each minute falls in, so the last twelfth reads ember before the case gets
// there; a session with no end has no final stretch and draws one even colour.
const heat = (m: TFaceModel, end: number, lo: number): CSSProperties =>
  m.indef
    ? { backgroundImage: 'none', backgroundSize: 'auto', backgroundPosition: '0 0', backgroundColor: m.mc1 }
    : {
        backgroundImage: `linear-gradient(270deg, ${m.heat(0.05)} 0 8.4%, ${m.heat(0.2)} 0 25%, ${m.heat(0.4)} 0 50%, ${m.heat(0.6)} 0)`,
        backgroundSize: `${end * PX}px 100%`,
        backgroundPosition: `right ${-lo * PX}px top 0`,
        backgroundRepeat: 'no-repeat',
        backgroundColor: m.heat(0.6),
      };

// A steel tape measure: the blade slides back into its case as time goes, and the mark at the mouth is the time left.
// A session with no end pulls the blade out instead.
export default function Tape({ m }: IDrawProps) {
  const { theme, accent } = m;
  const now = atRest(m) ? 0 : m.shownSec / 60;
  // The drawn stretch also covers where the blade was a second ago, so a jump of some minutes glides past real marks.
  const [trail, setTrail] = useState({ now, was: now });
  if (trail.now !== now) setTrail({ now, was: trail.now });
  const glide = Math.abs(now - trail.was) <= MAX_GLIDE;
  const was = glide ? trail.was : now;
  const lo = Math.max(0, Math.floor(Math.min(now, was)) - REACH);
  const hi = Math.ceil(Math.max(now, was)) + 1;
  const marks = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((i) => i > 0);
  const end = Math.max(5, Math.ceil(m.total / 60));
  const blade = BLADE[theme];
  const [tape, seam] = WOUND[theme];
  const strip: CSSProperties = { position: 'absolute', left: -hi * PX, width: (hi - lo) * PX };
  // The coil in the case grows by what has been wound in, or shrinks as a no-end session pulls it out.
  const wound = m.indef ? 1 - Math.min(1, m.r / 28_800) : 1 - m.ringFrac;
  return (
    <>
      <Status m={m} style={{ position: 'absolute', left: 18, top: 10, height: 22 }} />
      <div style={{ position: 'absolute', left: 14, top: 30 }}>
        <Reading
          m={m}
          play={pushUp}
          clip
          style={{
            height: 122,
            alignItems: 'center',
            fontFamily: DISPLAY,
            fontStretch: '75%',
            fontSize: fitSize(m.digits, 126, 326, 0.53),
            fontWeight: 700,
            letterSpacing: '-0.02em',
          }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          left: MOUTH - 4,
          top: BLADE_Y - 8,
          width: 360 - MOUTH + 4,
          height: BLADE_H + 24,
          overflow: 'hidden',
          maskImage: 'linear-gradient(90deg, #000 78%, transparent)',
          WebkitMaskImage: 'linear-gradient(90deg, #000 78%, transparent)',
        }}
      >
        <div
          className={glide ? 'af-tr' : undefined}
          style={{
            position: 'absolute',
            left: 4,
            top: 8,
            width: 0,
            height: BLADE_H,
            transform: `translateX(${(now * PX).toFixed(1)}px)`,
          }}
        >
          <div
            style={{
              ...strip,
              top: 0,
              height: BLADE_H,
              background: blade.steel,
              boxShadow: `inset 0 1px 0 ${blade.edge}, inset 0 -1px 0 ${blade.edge}, 0 8px 12px ${m.night ? BLACK(0.5) : NAVY(0.16)}`,
            }}
          />
          <div className={D} style={{ ...strip, top: 1, height: 19, ...ticks(blade.ink) }} />
          <div
            style={{
              ...strip,
              top: BLADE_H - 13,
              height: 12,
              borderTop: `1.5px solid ${blade.ink}`,
              ...heat(m, end, lo),
            }}
          />
          {marks.map((i) => {
            const five = i % 5 === 0;
            return (
              <span
                key={i}
                className={D}
                style={{
                  position: 'absolute',
                  left: -i * PX - 15,
                  top: 22,
                  width: 32,
                  height: 24,
                  borderRadius: 3,
                  textAlign: 'center',
                  whiteSpace: 'nowrap',
                  fontFamily: DISPLAY,
                  fontStretch: '75%',
                  fontSize: 23,
                  lineHeight: '24px',
                  fontWeight: 700,
                  fontVariantNumeric: 'tabular-nums',
                  color: five ? blade.blockInk : blade.ink,
                  background: five ? blade.block : undefined,
                }}
              >
                {mark(i)}
              </span>
            );
          })}
          {lo === 0 && (
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: -5,
                width: 9,
                height: BLADE_H + 15,
                borderRadius: '1px 3px 3px 1px',
                background: HOOK[theme],
              }}
            />
          )}
        </div>
      </div>
      <div
        className={PLATE}
        style={{
          position: 'absolute',
          left: CASE_X,
          top: CASE_Y,
          width: CASE_W,
          height: CASE_H,
          borderRadius: '40px 30px 12px 30px',
          ...themed(theme, HOUSING),
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 16,
            top: 20,
            width: COIL + 4,
            height: COIL + 4,
            borderRadius: '50%',
            ...WINDOW[theme],
          }}
        >
          <div
            className="af-tr"
            style={{
              position: 'absolute',
              left: 2,
              top: 2,
              width: COIL,
              height: COIL,
              borderRadius: '50%',
              background: `repeating-radial-gradient(circle, ${tape} 0 2.4px, ${seam} 2.4px 3.4px)`,
              transform: `scale(${(0.42 + 0.56 * wound).toFixed(3)})`,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: COIL / 2 - 10,
              top: COIL / 2 - 10,
              width: 24,
              height: 24,
              borderRadius: '50%',
              background: m.hollow ? m.t.panel : accent,
              boxShadow: `inset 0 0 0 3px ${accent}, 0 0 0 2px ${m.t.panel}`,
            }}
          >
            <div className="afx-spinS" style={{ position: 'absolute', inset: 0 }}>
              <span
                style={{
                  position: 'absolute',
                  left: 11,
                  top: 4,
                  width: 2.5,
                  height: 16,
                  borderRadius: 1,
                  background: m.hollow ? accent : m.t.panel,
                }}
              />
            </div>
          </div>
        </div>
        <div
          style={{
            position: 'absolute',
            left: CASE_W - 5,
            top: BLADE_Y - CASE_Y - 9,
            width: 6,
            height: BLADE_H + 18,
            borderRadius: 3,
            background: accent,
          }}
        />
      </div>
      <EndLine m={m} px={15} style={{ position: 'absolute', left: 18, top: 286, whiteSpace: 'nowrap' }} />
    </>
  );
}
