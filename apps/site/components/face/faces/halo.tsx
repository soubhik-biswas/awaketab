import { type CSSProperties, useId } from 'react';
import { BLACK, NAVY, WHITE } from '../art';
import { crossFade, fitSize, Reading, Status } from '../change';
import { alpha, CX, f1 } from '../geometry';
import { D, DISPLAY, EndLine, type IDrawProps, Svg } from '../kit';

const CYAN = '#3FB8FF';
const VIOLET = '#7B5CFF';
const HY = 82;
const RX = 126;
const RY = 40;
const cosOf = (deg: number): number => Math.cos((deg * Math.PI) / 180);
// Half the tube's thickness: the hoop is seen from below its rim, so its near side is the thicker one.
const half = (deg: number): number => 6 - 2.6 * cosOf(deg);

// A point off the hoop's centre line, k half-thicknesses outward; 0° is the far side, running clockwise.
const at = (deg: number, k = 0): readonly [number, number] => {
  const c = cosOf(deg);
  const s = Math.sin((deg * Math.PI) / 180);
  const [nx, ny] = [s / RX, -c / RY];
  const w = (half(deg) * k) / Math.hypot(nx, ny);
  return [CX + RX * s + nx * w, HY - RY * c + ny * w];
};

const tube = (to: number, k1: number, k2: number): string => {
  const stops = Array.from({ length: Math.ceil(to / 5) + 1 }, (_, i) => Math.min(to, i * 5));
  const side = (k: number) => stops.map((deg) => at(deg, k).map(f1).join(' '));
  return `M${side(k2).join('L')}L${side(k1).reverse().join('L')}Z`;
};
const TRACK = tube(360, -1, 1);

// Shrunk around the float loop and restored inside it, so the hoop travels only two fifths as far.
const CALM: CSSProperties = { transform: 'scale(.4)', transformOrigin: '0 0' };
const RESTORE: CSSProperties = { transform: 'scale(2.5)', transformOrigin: '0 0' };
const box: CSSProperties = { position: 'absolute', left: 0, top: 0, width: 360, height: 310 };

// A hoop of light hovering over the time; what is left of it is what still shines.
export default function Halo({ m }: IDrawProps) {
  const { t, accent } = m;
  const id = `af-halo${useId().replace(/[^a-zA-Z0-9_-]/gu, '')}`;
  const deg = 360 * m.ringFrac;
  const on = deg > 0;
  const paint = `url(#${id})`;
  const lit = on ? tube(deg, -1, 1) : '';
  const [x, y] = at(deg);
  const bead = half(deg) + 4;
  const tip = m.multi ? VIOLET : accent;
  const op = m.st === 'idle' ? 0.45 : m.st === 'starting' ? 0.6 : 1;
  return (
    <>
      <div style={{ ...box, opacity: m.awake ? 1 : 0 }}>
        <div
          className={`afx-breath ${D}`}
          style={{
            position: 'absolute',
            left: 20,
            top: 88,
            width: 320,
            height: 200,
            background: `radial-gradient(50% 100% at 50% 0%, ${alpha(CYAN, m.night ? 0x52 : 0x38)}, ${alpha(VIOLET, m.night ? 0x1f : 0x14)} 55%, transparent)`,
          }}
        />
      </div>
      <div style={{ ...box, ...CALM }}>
        <div className="afx-float" style={box}>
          <div style={{ ...box, ...RESTORE }}>
            {m.awake && (
              <div className={D} style={{ ...box, filter: 'blur(13px)', opacity: m.night ? 0.85 : 0.4 }}>
                <Svg>
                  <path d={lit} fill={paint} stroke={paint} strokeWidth="9" />
                </Svg>
              </div>
            )}
            <Svg>
              <defs>
                <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={CX + RX} y1={HY} x2={CX - RX} y2={HY}>
                  <stop offset="0" style={{ stopColor: m.multi ? m.lamp : accent }} />
                  <stop offset=".5" style={{ stopColor: m.multi ? CYAN : accent }} />
                  <stop offset="1" style={{ stopColor: tip }} />
                </linearGradient>
              </defs>
              <path d={TRACK} style={{ fill: t.track }} />
              <path className={D} d={tube(360, 0.35, 1)} style={{ fill: m.night ? BLACK(0.25) : NAVY(0.06) }} />
              {on && (
                <g opacity={op}>
                  <circle cx={CX} cy={HY - RY} r={f1(half(0))} fill={paint} />
                  <path d={lit} fill={paint} />
                  <path className={D} d={tube(deg, -0.45, 0.15)} style={{ fill: WHITE(m.awake ? 0.6 : 0.2) }} />
                </g>
              )}
              <circle
                className="afx-pulse"
                cx={f1(x)}
                cy={f1(y)}
                r={f1(bead + 4)}
                opacity={m.haloOp}
                style={{ fill: tip }}
              />
              <circle
                cx={f1(x)}
                cy={f1(y)}
                r={f1(bead)}
                strokeWidth="3.5"
                style={{ fill: m.hollow ? t.panel : '#FFFFFF', stroke: tip }}
              />
            </Svg>
          </div>
        </div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 138,
          width: 360,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Reading
          m={m}
          play={crossFade}
          mark={m.multi ? m.mc2 : accent}
          style={{
            fontFamily: DISPLAY,
            fontSize: fitSize(m.digits, 98, 304),
            fontWeight: 600,
            letterSpacing: '-0.045em',
            color: m.st === 'up' ? t.ink2 : t.ink,
            // The figures catch the hoop's light on their upper edges.
            textShadow:
              m.awake && m.night ? `0 -1.5px 0 ${alpha(CYAN, 0xb3)}, 0 -8px 26px ${alpha(CYAN, 0x59)}` : 'none',
          }}
        />
        <Status m={m} style={{ marginTop: 6 }} />
        <EndLine m={m} px={15} style={{ marginTop: 5, maxWidth: 320, textAlign: 'center', lineHeight: 1.15 }} />
      </div>
    </>
  );
}
