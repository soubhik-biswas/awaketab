import type { CSSProperties } from 'react';
import { BLACK, NAVY, type TThemed, WHITE } from '../art';
import { moves, Reel } from '../change';
import { alpha, arc, f1, P, ticks } from '../geometry';
import { D, DialLabel, DISPLAY, EndLine, hand, type IDrawProps, Kicker, L, lmin, Svg, windowAt } from '../kit';
import type { TFaceModel } from '../model';
import { band, Crystal, Lamp, minutesSpan, snug } from './analog-dial';

// The minute track skips the minutes either side of 12, where the two lume dots flank the triangle.
const MINOR = ticks(127, 135, 60, (i) => i % 5 !== 0 && i !== 1 && i !== 59);
const MAJOR = ticks(120, 135, 60, (i) => i % 5 === 0 && i !== 0);
const DOTS = [P(130, -8), P(130, 8)] as const;
// The counter window takes the place of 5, 6 and 7.
const HOURS = [1, 2, 3, 4, 8, 9, 10, 11];

// A matte dial sunk below the plate's rim: black by night, white enamel by day.
const DIAL: TThemed<CSSProperties> = {
  light: {
    background: 'radial-gradient(130% 100% at 30% 8%, #FFFFFF 0%, #F1F3F7 52%, #D8DCE6 100%)',
    boxShadow: `inset 0 4px 10px ${NAVY(0.2)}, inset 0 -1px 0 #FFFFFF`,
  },
  dark: {
    background: 'radial-gradient(130% 100% at 30% 8%, #2A2D33 0%, #121419 48%, #050608 100%)',
    boxShadow: `inset 0 4px 10px ${BLACK(0.8)}, inset 0 -1px 0 ${WHITE(0.08)}`,
  },
  oled: { background: '#000000', boxShadow: 'inset 0 0 0 1px #141821' },
};
// Two-facet steel lit from the top left; blackened steel on the white dial.
const STEEL: TThemed<string> = {
  light: 'linear-gradient(90deg, #39435A 50%, #0B1020 50%)',
  dark: 'linear-gradient(90deg, #E4E8F0 50%, #8C95A7 50%)',
  oled: 'linear-gradient(90deg, #D5DAE3 50%, #7F889A 50%)',
};
const LUME: TThemed<string> = { light: '#FFFDF3', dark: '#FBF4DC', oled: '#EFE8D0' };
const LUME_EDGE: TThemed<string> = { light: '#0B1020', dark: '#1B1D22', oled: '#101216' };
const CAP: TThemed<string> = {
  light: 'radial-gradient(circle at 35% 30%, #56607A, #0B1020 70%)',
  dark: 'radial-gradient(circle at 35% 30%, #F4F6FA, #9AA3B5 55%, #4B5366)',
  oled: 'radial-gradient(circle at 35% 30%, #F4F6FA, #9AA3B5 55%, #4B5366)',
};
interface ICounter {
  frame: CSSProperties;
  drum: string;
  minutes: string;
  // Dark at the top and bottom of the window, where the drums turn away from the light.
  curve: string;
}
const COUNTER: TThemed<ICounter> = {
  light: {
    frame: {
      background: 'linear-gradient(180deg, #FDFDFE, #E4E7EF)',
      boxShadow: `0 8px 18px ${NAVY(0.24)}, 0 0 0 1px #C3C8D5, inset 0 1.5px 0 #FFFFFF`,
    },
    drum: '#FFFFFF',
    minutes: '#0B1020',
    curve: `linear-gradient(180deg, ${NAVY(0.3)} 0%, transparent 24%, transparent 76%, ${NAVY(0.24)} 100%)`,
  },
  dark: {
    frame: {
      background: 'linear-gradient(180deg, #2B2F38, #14161C)',
      boxShadow: `0 10px 22px ${BLACK(0.7)}, 0 0 0 1px #3D4350, inset 0 1.5px 0 ${WHITE(0.16)}`,
    },
    drum: '#0B0C10',
    minutes: '#F7F4EA',
    curve: `linear-gradient(180deg, ${BLACK(0.85)} 0%, transparent 24%, transparent 76%, ${BLACK(0.75)} 100%)`,
  },
  oled: {
    frame: { background: '#000000', boxShadow: '0 0 0 1px #2B3140' },
    drum: '#0A0C11',
    minutes: '#F2EFE4',
    curve: `linear-gradient(180deg, ${BLACK(0.85)} 0%, transparent 24%, transparent 76%, ${BLACK(0.75)} 100%)`,
  },
};
const ROW_W = 134;
const ROW_H = 38;

// The time left on turning drums, as in an altimeter.
function Drums({ m }: { m: TFaceModel }) {
  const c = COUNTER[m.theme];
  const chars = Array.from(m.digits);
  const colons = chars.filter((ch) => ch === ':').length;
  const w = Math.min(29, Math.floor((ROW_W - colons * 9) / (chars.length - colons)));
  const fs = Math.min(39, Math.floor(w * 1.45));
  const on = moves(m);
  const text: CSSProperties = { fontFamily: DISPLAY, fontWeight: 700, fontVariantNumeric: 'tabular-nums' };
  if (m.digits === '∞')
    return <span style={{ ...text, height: ROW_H, lineHeight: `${ROW_H}px`, fontSize: 46, color: c.minutes }}>∞</span>;
  return (
    <span style={{ position: 'relative', display: 'flex', justifyContent: 'center', height: ROW_H, ...text }}>
      {chars.map((ch, i) => {
        const fromRight = chars.length - 1 - i;
        if (ch === ':')
          return (
            <span
              key={fromRight}
              className="afx-blink"
              style={{ width: 9, textAlign: 'center', lineHeight: '35px', fontSize: fs * 0.8, color: m.accent }}
            >
              :
            </span>
          );
        // The figure's place from the right, colons left out: tens of seconds and of minutes run from 5 to 0.
        const place = chars.slice(i + 1).filter((x) => x !== ':').length;
        return (
          <Reel
            key={fromRight}
            d={Number(ch)}
            mod={place === 1 || place === 3 ? 6 : 10}
            on={on}
            w={w - 1.5}
            h={ROW_H}
            pitch={36}
            fs={fs}
            ms={720}
            style={{ marginRight: 1.5, borderRadius: 4, background: c.drum, color: place < 2 ? m.accent : c.minutes }}
          />
        );
      })}
      <span className={D} style={{ position: 'absolute', inset: 0, borderRadius: 4, background: c.curve }} />
    </span>
  );
}

// A sword hand: a straight blade to a short point, narrowing behind the pivot, with an ivory lume inlay.
function Sword({
  m,
  cls,
  len,
  tail,
  w,
  deg,
  deg0,
}: {
  m: TFaceModel;
  cls: string;
  len: number;
  tail: number;
  w: number;
  deg: number;
  deg0: number;
}) {
  const pivot = ((len / (len + tail)) * 100).toFixed(1);
  const iw = Math.round(w * 0.56);
  const shade = m.night ? BLACK(0.65) : NAVY(0.32);
  return (
    <div className={cls} style={hand(len, tail, w, deg, deg0, 'none', { filter: `drop-shadow(1px 4px 3px ${shade})` })}>
      <span
        style={{
          position: 'absolute',
          inset: 0,
          background: STEEL[m.theme],
          clipPath: `polygon(50% 0, 100% 9%, 100% ${pivot}%, 68% 100%, 32% 100%, 0 ${pivot}%, 0 9%)`,
        }}
      >
        <span
          style={{
            position: 'absolute',
            left: (w - iw) / 2,
            top: 9,
            width: iw,
            height: len - 28,
            background: LUME[m.theme],
            clipPath: `polygon(50% 0, 100% ${String(iw / 2)}px, 100% 100%, 0 100%, 0 ${String(iw / 2)}px)`,
          }}
        />
      </span>
    </div>
  );
}

// Aviator dial with an altimeter counter for the time left, sword hands and a bug on the minute track at the end time.
export default function Pilot({ m }: IDrawProps) {
  const { t, accent } = m;
  const span = minutesSpan(m);
  const end = m.minDeg + span;
  const lume = LUME[m.theme];
  const edge = LUME_EDGE[m.theme];
  // The striped warning flag an instrument shows when its reading must not be trusted.
  const flag = (
    <span
      style={{
        flex: 'none',
        width: 15,
        height: 9,
        borderRadius: 2,
        background: `repeating-linear-gradient(120deg, ${accent} 0 3px, transparent 3px 6px)`,
      }}
    />
  );
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: 40,
          top: 15,
          width: 280,
          height: 280,
          borderRadius: '50%',
          ...DIAL[m.theme],
        }}
      />
      <Svg>
        <path d={band(118, 137, m.minDeg, span)} style={{ fill: alpha(accent, m.night ? 0x42 : 0x33) }} />
        <path d={arc(137.5, m.minDeg, end)} fill="none" strokeWidth="2.5" style={{ stroke: accent }} />
        <path className={D} d={MINOR} strokeWidth="1.4" opacity=".75" style={{ stroke: t.ink2 }} />
        <path d={MAJOR} strokeWidth="4" style={{ stroke: t.ink }} />
        <path
          d="M167 20H193L180 49Z"
          strokeWidth="1.6"
          strokeLinejoin="round"
          style={{ fill: lume, stroke: m.night ? lume : edge }}
        />
        {DOTS.map(([x, y]) => (
          <circle key={x} cx={f1(x)} cy={f1(y)} r="3" strokeWidth="1" style={{ fill: lume, stroke: edge }} />
        ))}
        {span > 0 && span < 359.9 && (
          <path
            d="M169 12H191V27H187L180 19L173 27H169Z"
            transform={`rotate(${f1(end)} 180 155)`}
            strokeWidth="1.5"
            strokeLinejoin="round"
            style={{ fill: accent, stroke: t.panel }}
          />
        )}
      </Svg>
      {HOURS.map((n) => (
        <DialLabel
          key={n}
          m={m}
          text={String(n)}
          rr={98}
          deg={n * 30}
          fs={32}
          color={t.ink}
          extra={{
            fontFamily: DISPLAY,
            fontWeight: 700,
            letterSpacing: '-0.04em',
            textShadow: m.night ? `0 1px 0 ${BLACK(0.45)}` : undefined,
          }}
        />
      ))}
      <Sword m={m} cls="afx-h" len={76} tail={15} w={18} deg={m.hourDeg} deg0={m.hourDeg0} />
      <Sword m={m} cls="afx-m" len={118} tail={17} w={13} deg={m.minDeg} deg0={m.minDeg0} />
      <div className="afx-s" style={hand(128, 30, 2, m.secDeg, m.secDeg0, accent)}>
        <span
          style={{
            position: 'absolute',
            left: -3,
            bottom: 0,
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: accent,
          }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 171,
          top: 146,
          width: 18,
          height: 18,
          borderRadius: '50%',
          background: CAP[m.theme],
          boxShadow: `0 2px 4px ${BLACK(0.5)}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span style={{ width: 5, height: 5, borderRadius: '50%', background: accent }} />
      </div>
      <div
        style={{
          ...windowAt(180, 172, ROW_W + 10, 78),
          height: 'auto',
          padding: '4px 5px 5px',
          flexDirection: 'column',
          gap: 2,
          borderRadius: 11,
          ...COUNTER[m.theme].frame,
        }}
      >
        <span className={L} style={{ display: 'flex', alignItems: 'center', gap: 7, minHeight: lmin(13) }}>
          {m.hollow ? flag : <Lamp m={m} size={7} />}
          <Kicker m={m} style={snug(m)} />
          {m.hollow && flag}
        </span>
        <Drums m={m} />
        <EndLine
          m={m}
          brief
          px={12}
          style={{
            maxWidth: ROW_W + 4,
            color: t.ink,
            lineHeight: 1.1,
            textAlign: 'center',
            textWrap: 'balance',
            whiteSpace: 'normal',
          }}
        />
      </div>
      <Crystal m={m} />
    </>
  );
}
