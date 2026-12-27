import type { CSSProperties } from 'react';
import { BLACK, HOUSING, NAVY, type TThemed, WHITE } from '../art';
import { crossFade, fitSize, Reading, Status } from '../change';
import { alpha, arc, f1, P } from '../geometry';
import { card, D, DialLabel, DISPLAY, EndLine, type IDrawProps, PLATE } from '../kit';

// The window, and the needle's pivot hidden just under its lower edge.
const W = 304;
const H = 166;
const GX = W / 2;
const GY = 188;
const GR = 143;
const SPAN = 52;
const NEEDLE = 137;
const gA = (f: number): number => -SPAN + 2 * SPAN * f;
const span = (rr: number, from: number, to: number): string => arc(rr, gA(from), gA(to), GX, GY);
const scale = (r1: number, keep: (i: number) => boolean): string => {
  let d = '';
  for (let i = 0; i <= 40; i++) {
    if (!keep(i)) continue;
    const [ax, ay] = P(r1, gA(i / 40), GX, GY);
    const [bx, by] = P(GR, gA(i / 40), GX, GY);
    d += `M${f1(ax)} ${f1(ay)}L${f1(bx)} ${f1(by)}`;
  }
  return d;
};
const MINOR = scale(135, (i) => i % 5 !== 0);
const MID = scale(131, (i) => i % 5 === 0 && i % 10 !== 0);
const MAJOR = scale(127, (i) => i % 10 === 0);

// The meter's printed card: ivory by day, smoked glass at night.
const PAPER: TThemed<CSSProperties> = {
  light: {
    background: 'linear-gradient(180deg, #FFFDF5, #F2ECDC)',
    boxShadow: `inset 0 4px 12px ${NAVY(0.16)}, 0 0 0 1px #D8D3C4`,
  },
  dark: {
    background: 'linear-gradient(180deg, #14171E, #0A0C10)',
    boxShadow: `inset 0 5px 16px ${BLACK(0.75)}, 0 0 0 1px #05060A, 0 1px 0 1px ${WHITE(0.06)}`,
  },
  oled: { background: '#000000', boxShadow: '0 0 0 1px #1A2236' },
};
const HOOD: TThemed<string> = {
  light: 'radial-gradient(circle at 50% 20%, #59627A, #171C2B 70%)',
  dark: 'radial-gradient(circle at 50% 20%, #3A3F4C, #101218 70%)',
  oled: '#12151C',
};

const layer: CSSProperties = {
  position: 'absolute',
  left: 0,
  top: 0,
  width: W,
  height: H,
  transformOrigin: `${GX}px ${GY}px`,
};

function Needle({ deg, color, w }: { deg: number; color: string; w: number }) {
  return (
    <div className="af-tr" style={{ ...layer, transform: `rotate(${deg.toFixed(2)}deg)` }}>
      <div className="afx-jit" style={layer}>
        <div
          style={{
            position: 'absolute',
            left: GX - w / 2,
            top: GY - NEEDLE,
            width: w,
            height: NEEDLE,
            background: color,
            clipPath: 'polygon(34% 0, 66% 0, 100% 100%, 0 100%)',
          }}
        />
      </div>
    </div>
  );
}

// A studio meter: a long needle swings over a backlit card, down into the last five minutes.
export default function Gauge({ m }: IDrawProps) {
  const { t, accent } = m;
  const f = m.ringFrac;
  const warn = m.total > 0 && !m.indef ? Math.min(1, 300 / m.total) : 0;
  const deg = gA(f);
  const digits = (
    <Reading
      m={m}
      play={crossFade}
      style={{
        flex: 'none',
        fontFamily: DISPLAY,
        fontSize: m.compact ? fitSize(m.digits, 86, 272) : fitSize(m.digits, 62, 168),
        fontWeight: 700,
        letterSpacing: '-0.045em',
        color: m.st === 'up' ? t.ink2 : t.ink,
      }}
    />
  );
  return (
    <div className={PLATE} style={card(m, { borderRadius: 48, ...HOUSING[m.theme] })}>
      <div
        style={{
          position: 'absolute',
          left: 14,
          top: 14,
          width: W,
          height: H,
          borderRadius: '34px 34px 14px 14px',
          overflow: 'hidden',
          ...PAPER[m.theme],
        }}
      >
        <div
          style={{
            ...layer,
            opacity: m.awake ? 1 : 0,
            background: `radial-gradient(72% 105% at 50% 112%, ${alpha(accent, m.night ? 0x6b : 0x3d)}, ${alpha(accent, 0x17)} 60%, transparent)`,
          }}
        />
        <svg style={{ position: 'absolute', left: 0, top: 0 }} width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
          <path d={span(GR, 0, 1)} fill="none" strokeWidth="2" style={{ stroke: t.ink }} />
          <path className={D} d={MINOR} strokeWidth="1.2" opacity=".7" style={{ stroke: t.ink2 }} />
          <path className={D} d={MID} strokeWidth="1.8" style={{ stroke: t.ink }} />
          <path d={MAJOR} strokeWidth="3" style={{ stroke: t.ink }} />
          <path d={span(GR - 4, 0, warn)} fill="none" strokeWidth="10" style={{ stroke: m.fill.ember }} />
          <path d={span(117, 0, 1)} fill="none" strokeWidth="6" opacity=".7" style={{ stroke: t.track }} />
          <path
            d={span(117, 0, f)}
            fill="none"
            strokeWidth="6"
            strokeDasharray={m.st === 'starting' ? '4 5' : undefined}
            opacity={m.hollow ? 0.55 : 1}
            style={{ stroke: accent }}
          />
        </svg>
        {(m.total > 0 && !m.indef ? [0, 0.25, 0.5, 0.75, 1] : []).map((q) => (
          <DialLabel
            key={q}
            m={m}
            text={String(Math.round((m.total / 60) * q))}
            rr={157}
            deg={gA(q)}
            fs={14}
            color={t.ink}
            extra={{ fontFamily: DISPLAY, fontWeight: 700 }}
            cx={GX}
            cy={GY}
          />
        ))}
        {m.theme !== 'oled' && (
          <div className={D} style={{ ...layer, transform: 'translate(5px, 4px)' }}>
            <Needle deg={deg} color={m.night ? BLACK(0.45) : NAVY(0.16)} w={5} />
          </div>
        )}
        <Needle deg={deg} color={m.theme === 'light' ? '#0B1020' : '#F4F6FA'} w={5} />
        <div
          style={{
            position: 'absolute',
            left: GX - 40,
            top: GY - 40,
            width: 80,
            height: 80,
            borderRadius: '50%',
            background: HOOD[m.theme],
            boxShadow: `0 -1px 0 ${WHITE(0.12)}, 0 -4px 10px ${BLACK(0.3)}`,
          }}
        />
        <div
          className={D}
          style={{
            ...layer,
            background: `linear-gradient(112deg, ${WHITE(m.theme === 'light' ? 0.5 : 0.07)} 0 24%, transparent 24.5%)`,
          }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 28,
          top: 186,
          width: 276,
          height: 88,
          display: 'flex',
          alignItems: 'center',
          justifyContent: m.compact ? 'center' : 'space-between',
          gap: 6,
        }}
      >
        {digits}
        {!m.compact && (
          <span
            style={{
              flex: '0 1 auto',
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              textAlign: 'right',
              lineHeight: 1.15,
              gap: 7,
            }}
          >
            <Status m={m} tight={m.LMIN > 0} style={{ justifyContent: 'flex-end', whiteSpace: 'nowrap' }} />
            <EndLine m={m} px={13} />
          </span>
        )}
      </div>
    </div>
  );
}
