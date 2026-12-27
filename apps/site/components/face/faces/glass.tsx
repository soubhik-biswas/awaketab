import type { CSSProperties } from 'react';
import { BLACK, NAVY, type TThemed, WHITE } from '../art';
import { crossFade, fitSize, Reading, Status } from '../change';
import { alpha, f1 } from '../geometry';
import { card, D, EndLine, type IDrawProps, PLATE } from '../kit';

// Pastel orbs behind clear reeded glass by day; lit orbs behind smoked glass at night.
const ART = {
  light: {
    ground:
      'radial-gradient(110% 80% at 15% 0%, #FFFFFF, transparent 55%), linear-gradient(160deg, #F7F8FD 0%, #EEF0F9 55%, #E6E9F5 100%)',
    lamp: '#7FDDB0',
    hues: ['#B6A0FF', '#8FCBFF'],
    shade: '#8F92C2',
    // One reed of the glass: light on its left flank, clear at the middle, shade where it meets the next.
    reed: `linear-gradient(90deg, ${WHITE(0.95)} 0, ${WHITE(0.35)} 18%, ${WHITE(0)} 48%, ${NAVY(0.03)} 74%, ${NAVY(0.15)} 100%)`,
    lip: WHITE(0.95),
    edge: `inset 1px 1px 0 ${WHITE(0.95)}, inset -1px -1px 0 ${WHITE(0.7)}, inset 4px 4px 8px -4px rgba(120,170,255,.4), inset -4px -4px 8px -4px rgba(255,140,210,.35), 0 0 0 1px ${NAVY(0.06)}`,
    drop: '0 28px 44px -20px rgba(70,64,140,.42), 0 2px 6px rgba(70,64,140,.1)',
    glow: 0x66,
  },
  night: {
    ground: 'radial-gradient(110% 80% at 15% 0%, #121733, transparent 60%), #070A16',
    lamp: '',
    hues: ['#7B5CFF', '#3FB8FF'],
    shade: '#04060E',
    reed: `linear-gradient(90deg, ${WHITE(0.3)} 0, ${WHITE(0.08)} 18%, ${WHITE(0)} 48%, ${BLACK(0.12)} 74%, ${BLACK(0.46)} 100%)`,
    lip: WHITE(0.26),
    edge: `inset 1px 1px 0 ${WHITE(0.34)}, inset -1px -1px 0 ${WHITE(0.1)}, inset 4px 4px 8px -4px rgba(124,187,255,.35), inset -4px -4px 8px -4px rgba(255,125,216,.26), 0 0 0 1px ${WHITE(0.06)}`,
    drop: `0 30px 50px -18px ${BLACK(0.75)}, 0 2px 6px ${BLACK(0.3)}`,
    glow: 0x38,
  },
} as const;
const OLED_GROUND = '#000000';
const BODY: TThemed<string> = { light: '#F3F5FC', dark: '#0C1022', oled: '#06080F' };

const PANE = { left: 30, top: 46, width: 272, height: 216 } as const;
const REED_H = 74;
const REED_W = 16;
const REEDS = PANE.width / REED_W;
// Each reed is a cylinder lens, so it shows this many times its own width of what lies behind it.
const LENS = 2.7;

interface IOrb {
  x: number;
  y: number;
  r: number;
  c: string;
}

const pale = (c: string, pct: number): string => `color-mix(in srgb, ${c} ${pct}%, #FFFFFF)`;
const shaded = (c: string, shade: string): string => `color-mix(in srgb, ${c} 72%, ${shade})`;

const ball = ({ x, y, r, c }: IOrb, shade: string): CSSProperties => ({
  position: 'absolute',
  left: Math.round(x - r),
  top: y - r,
  width: 2 * r,
  height: 2 * r,
  borderRadius: '50%',
  background: `radial-gradient(circle at 36% 26%, ${pale(c, 50)} 0%, ${c} 42%, ${shaded(c, shade)} 100%)`,
});

// The orb as reed i shows it, squeezed to a tall sliver. Drawn as a gradient, so the glass needs no filter.
const sliver = (i: number, { x, y, r, c }: IOrb, shade: string): string => {
  const at = REED_W / 2 + (x - PANE.left - (i + 0.5) * REED_W) / LENS;
  return `radial-gradient(${f1(r / LENS)}px ${r}px at ${f1(at)}px ${y - PANE.top}px, ${pale(c, 72)} 0%, ${c} 45%, ${shaded(c, shade)} 92%, transparent 100%)`;
};

// One slab of glass over the orbs: reeded above, where each reed bends the light into slivers, frosted below for the
// time. The lamp orb crosses behind it as the session runs.
export default function Glass({ m }: IDrawProps) {
  const a = m.night ? ART.night : ART.light;
  const dayLamp = m.lampValue === m.t.lamp ? ART.light.lamp : pale(m.lamp, 55);
  // By day a resting state is a pale tint of its colour rather than a heavy dark disc.
  const [c1, c2, c3] = m.multi
    ? [m.night ? m.lamp : dayLamp, a.hues[0], a.hues[1]]
    : m.night
      ? [m.accent, `color-mix(in srgb, ${m.accent} 45%, #0C1022)`, `color-mix(in srgb, ${m.accent} 30%, #0C1022)`]
      : [pale(m.accent, 45), pale(m.accent, 26), pale(m.accent, 16)];
  const gone = m.indef ? 0.4 : 1 - m.ringFrac;
  const lead: IOrb = { x: 92 + 146 * gone, y: 74, r: 60, c: c1 };
  const low: IOrb = { x: 288, y: 226, r: 76, c: c2 };
  const small: IOrb = { x: 282, y: 52, r: 27, c: c3 };
  const body = BODY[m.theme];
  // The frosted half shows the same orbs with their edges lost.
  const frost = [
    `radial-gradient(150px 110px at ${f1(lead.x - PANE.left)}px -14px, ${alpha(c1, a.glow * 1.5)}, transparent)`,
    `radial-gradient(150px 130px at ${low.x - PANE.left}px ${low.y - PANE.top - REED_H}px, ${alpha(c2, a.glow * 1.5)}, transparent)`,
    `linear-gradient(180deg, ${WHITE(m.night ? 0.05 : 0.6)}, ${WHITE(0)} 60%)`,
  ].join(', ');
  return (
    <div className={PLATE} style={card(m, { background: m.theme === 'oled' ? OLED_GROUND : a.ground })}>
      <div style={ball(low, a.shade)} />
      <div style={ball(small, a.shade)} />
      <div style={ball(lead, a.shade)} />
      <div style={{ position: 'absolute', ...PANE, borderRadius: 30, boxShadow: a.drop }} />
      <div
        style={{
          position: 'absolute',
          ...PANE,
          borderRadius: 30,
          overflow: 'hidden',
          isolation: 'isolate',
          background: body,
        }}
      >
        {Array.from({ length: REEDS }, (_, i) => (
          <span
            key={i}
            style={{
              position: 'absolute',
              left: i * REED_W,
              top: 0,
              width: REED_W,
              height: REED_H,
              background: `${a.reed}, ${sliver(i, lead, a.shade)}, ${sliver(i, small, a.shade)}, ${body}`,
            }}
          />
        ))}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: REED_H,
            width: PANE.width,
            height: PANE.height - REED_H,
            background: frost,
            boxShadow: `inset 0 1px 0 ${a.lip}`,
          }}
        />
        <div
          className={`afx-drift ${D}`}
          style={{
            position: 'absolute',
            left: 10,
            top: 104,
            width: 200,
            height: 120,
            borderRadius: '50%',
            background: `radial-gradient(closest-side, ${alpha(c3, a.glow)}, transparent)`,
          }}
        />
        <div style={{ position: 'absolute', inset: 0, borderRadius: 30, boxShadow: a.edge }} />
        <div
          style={{
            position: 'absolute',
            left: 8,
            top: REED_H,
            width: PANE.width - 16,
            height: PANE.height - REED_H,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 3,
            textAlign: 'center',
            color: m.night ? '#FFFFFF' : m.t.ink,
          }}
        >
          <Status m={m} style={{ lineHeight: 1.1, whiteSpace: 'nowrap' }} />
          <Reading
            m={m}
            play={crossFade}
            mark="currentColor"
            style={{ fontSize: fitSize(m.digits, 80, 250), fontWeight: 500, letterSpacing: '-0.055em' }}
          />
          <EndLine m={m} px={14} style={{ lineHeight: 1.15, textWrap: 'balance' }} />
        </div>
      </div>
    </div>
  );
}
