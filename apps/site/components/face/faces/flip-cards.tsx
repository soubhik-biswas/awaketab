'use client';

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { L, lmin, MONO } from '../kit';
import { flapMount, type IFlap, loadFlap, onFlapMount } from './flip-view';

export const CARD_W = 162;
export const CARD_H = 212;
const HINGE = 2;
const HALF = (CARD_H - HINGE) / 2;
const AXIS = CARD_H / 2;
const RADIUS = 22;
// The flaps still to fall lie in a pile under the card, each showing its lower edge.
export const LEAVES = 5;
const LEAF_STEP = 4;
const PILE = Array.from({ length: LEAVES }, (_, i) => i);

// One sheet styles both the still card React draws and the cards the split-flap view builds, so swapping one for the
// other changes no pixel. Porcelain by day, graphite at night, deep graphite in OLED; lit from the top left, with the
// axle pins at the hinge.
export const FLIP_CSS = `
.af-flip{position:relative;display:block;flex:none;width:${CARD_W}px;height:${CARD_H}px;isolation:isolate;border-radius:${RADIUS}px;font-family:var(--font-archivo),var(--font-inter),sans-serif;font-stretch:66%;font-size:168px;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums;color:var(--fc-ink);box-shadow:var(--fc-drop);
--fc-ink:#EEF2FA;--fc-top:radial-gradient(130% 90% at 22% 0%,rgba(255,255,255,.09),rgba(255,255,255,0) 62%),linear-gradient(180deg,rgba(255,255,255,.04),rgba(255,255,255,0) 55%,rgba(0,0,0,.2)),#262A36;--fc-bottom:linear-gradient(180deg,rgba(0,0,0,.42),rgba(0,0,0,.14) 9px,rgba(0,0,0,0) 26px,rgba(0,0,0,0) 60%,rgba(0,0,0,.16)),#1D2029;--fc-rim-top:inset 0 1px 0 rgba(255,255,255,.12),inset 1px 0 0 rgba(255,255,255,.035),inset 0 -1px 0 rgba(0,0,0,.4);--fc-rim-bottom:inset 0 1px 0 rgba(255,255,255,.07),inset 0 -1px 0 rgba(0,0,0,.35);--fc-gap:#050608;--fc-pin:#030405;--fc-leaf:linear-gradient(180deg,#0B0C10,#1F222C);--fc-leaf-rim:inset 0 -1px 0 rgba(255,255,255,.1),0 1px 1px rgba(0,0,0,.5);--fc-drop:0 28px 28px -12px rgba(0,0,0,.5),0 10px 18px rgba(0,0,0,.28);--fc-fall:linear-gradient(0deg,rgba(0,0,0,.62),rgba(0,0,0,.22));--fc-cover:linear-gradient(180deg,rgba(0,0,0,.6),rgba(0,0,0,.34));--fc-lift:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.12))}
.af.oled .af-flip{--fc-top:radial-gradient(130% 90% at 22% 0%,rgba(255,255,255,.06),rgba(255,255,255,0) 62%),linear-gradient(180deg,rgba(255,255,255,.02),rgba(255,255,255,0) 55%,rgba(0,0,0,.25)),#14161C;--fc-bottom:linear-gradient(180deg,rgba(0,0,0,.5),rgba(0,0,0,.16) 9px,rgba(0,0,0,0) 26px,rgba(0,0,0,0) 60%,rgba(0,0,0,.2)),#0F1116;--fc-rim-top:inset 0 1px 0 rgba(255,255,255,.08),inset 0 -1px 0 rgba(0,0,0,.5);--fc-rim-bottom:inset 0 1px 0 rgba(255,255,255,.045),inset 0 -1px 0 rgba(0,0,0,.4);--fc-gap:#000000;--fc-pin:#000000;--fc-leaf:#07080A;--fc-leaf-rim:inset 0 -1px 0 #232B3D;--fc-drop:0 0 0 1px #1A2236}
.af.light .af-flip{--fc-ink:#0B1020;--fc-top:radial-gradient(130% 90% at 22% 0%,#FFFFFF,rgba(255,255,255,0) 62%),linear-gradient(180deg,#FFFFFF,#F5F6FA 70%,#E9EBF2);--fc-bottom:linear-gradient(180deg,rgba(11,16,32,.13),rgba(11,16,32,.04) 9px,rgba(11,16,32,0) 24px,rgba(11,16,32,0) 60%,rgba(11,16,32,.06)),#F0F1F6;--fc-rim-top:inset 0 1px 0 #FFFFFF,inset 0 0 0 1px #D4D8E2,inset 0 -1px 0 #C3C8D5;--fc-rim-bottom:inset 0 1px 0 rgba(255,255,255,.9),inset 0 0 0 1px #D4D8E2,inset 0 -1px 0 #C3C8D5;--fc-gap:#9EA5B8;--fc-pin:#8B93A8;--fc-leaf:linear-gradient(180deg,#D3D8E3,#F4F5F9);--fc-leaf-rim:inset 0 -1px 0 #FFFFFF,0 1px 1px rgba(11,16,32,.28);--fc-drop:0 26px 24px -14px rgba(11,16,32,.22),0 8px 18px rgba(11,16,32,.08);--fc-fall:linear-gradient(0deg,rgba(11,16,32,.3),rgba(11,16,32,.08));--fc-cover:linear-gradient(180deg,rgba(11,16,32,.26),rgba(11,16,32,.12));--fc-lift:linear-gradient(180deg,rgba(255,255,255,.5),rgba(255,255,255,.85))}
.af-flip::before{content:"";position:absolute;left:1px;right:1px;top:${HALF - 2}px;height:${HINGE + 4}px;background:var(--fc-gap)}
.af-flip::after{content:"";position:absolute;left:0;top:${AXIS - 4}px;z-index:3;width:${CARD_W}px;height:8px;background:radial-gradient(circle at 0 50%,var(--fc-pin) 3px,transparent 3.5px),radial-gradient(circle at 100% 50%,var(--fc-pin) 3px,transparent 3.5px);pointer-events:none}
.af-flip .af-leaf{position:absolute;z-index:-1;top:${CARD_H - 48}px;height:48px;border-radius:0 0 ${RADIUS}px ${RADIUS}px;background:var(--fc-leaf);box-shadow:var(--fc-leaf-rim);transition:transform .9s cubic-bezier(.2,.8,.2,1),opacity .9s ease-out}
.af-flip .af-flip-unit{position:absolute;left:16px;top:13px;z-index:4;font-family:${MONO};font-stretch:100%;font-size:${lmin(12)};font-weight:400;line-height:1.2;letter-spacing:.14em;opacity:.72}
.af-flip .tick-flip{position:absolute;left:0;top:0;display:block;width:${CARD_W}px;height:${CARD_H}px}
.af-flip .tick-flip:not(:empty)+.tick-flip{visibility:hidden}
.af-flip .tick-flip-spacer,.af-flip .tick-flip-shadow,.af-flip .tick-flip-card-shadow{display:none}
.af-flip .tick-flip-card{position:absolute;left:0;top:0;z-index:1;display:block;width:${CARD_W}px;height:${CARD_H}px;perspective:960px}
.af-flip .tick-flip-panel{position:absolute;left:0;display:block;width:${CARD_W}px;height:${HALF}px;overflow:hidden;transform:rotateX(0deg);backface-visibility:hidden;-webkit-backface-visibility:hidden}
.af-flip .tick-flip-panel-front{top:0;z-index:2;transform-origin:50% ${AXIS}px;border-radius:${RADIUS}px ${RADIUS}px 3px 3px;background:var(--fc-top);box-shadow:var(--fc-rim-top)}
.af-flip .tick-flip-panel-back{top:${HALF + HINGE}px;z-index:1;transform-origin:50% ${AXIS - HALF - HINGE}px;border-radius:3px 3px ${RADIUS}px ${RADIUS}px;background:var(--fc-bottom);box-shadow:var(--fc-rim-bottom)}
.af-flip .tick-flip-panel-front-text,.af-flip .tick-flip-panel-back-text{position:absolute;left:0;top:0;display:block;width:${CARD_W}px;height:${HALF}px}
.af-flip .tick-flip-panel-text-wrapper{position:absolute;left:0;top:0;display:block;width:${CARD_W}px;height:${CARD_H}px;padding-left:.01em;line-height:${CARD_H}px;text-align:center;white-space:pre}
.af-flip .tick-flip-panel-back-text .tick-flip-panel-text-wrapper{top:-${HALF + HINGE}px}
.af-flip .tick-flip-panel-front-shadow,.af-flip .tick-flip-panel-back-shadow,.af-flip .tick-flip-panel-back-highlight{position:absolute;left:0;top:0;display:block;width:${CARD_W}px;height:${HALF}px;opacity:0}
.af-flip .tick-flip-panel-front-shadow{background:var(--fc-fall)}
.af-flip .tick-flip-panel-back-shadow{background:var(--fc-cover)}
.af-flip .tick-flip-panel-back-highlight{background:var(--fc-lift)}
`;

function Half({ side, value }: { side: 'front' | 'back'; value: string }) {
  return (
    <span className={`tick-flip-panel-${side} tick-flip-panel`}>
      <span className={`tick-flip-panel-${side}-text`}>
        <span className="tick-flip-panel-text-wrapper">{value}</span>
      </span>
    </span>
  );
}

interface ICard {
  value: string;
  unit: string;
  // How many leaves lie under the card.
  pile: number;
  flap: boolean;
}

// One split-flap card. It is drawn still; where motion is allowed the split-flap view takes over and, whenever the
// value changes, folds the old top half down over the hinge onto the new value.
export function FlipCard({ value, unit, pile, flap }: ICard) {
  const host = useRef<HTMLSpanElement>(null);
  const view = useRef<IFlap | null>(null);
  const mount = useSyncExternalStore(onFlapMount, flapMount, () => null);

  useEffect(() => {
    if (flap) loadFlap();
  }, [flap]);

  useLayoutEffect(() => {
    const el = host.current;
    if (!flap || !mount || !el) return;
    if (view.current) view.current.set(value);
    else view.current = mount(el, value);
  }, [flap, mount, value]);

  useLayoutEffect(() => {
    if (!flap || !mount) return;
    return () => {
      view.current?.destroy();
      view.current = null;
    };
  }, [flap, mount]);

  return (
    <span className="af-flip">
      {PILE.map((i) => (
        <span
          key={i}
          className="af-leaf"
          style={{
            // The leaf furthest down is the first to go, and slides up behind the card.
            left: 1 + i * 2,
            right: 1 + i * 2,
            zIndex: -1 - i,
            opacity: i < pile ? 1 : 0,
            transform: `translateY(${i < pile ? (i + 1) * LEAF_STEP : 0}px)`,
          }}
        />
      ))}
      <span className={`af-flip-unit ${L}`}>{unit}</span>
      <span ref={host} className="tick-flip" />
      <span className="tick-flip">
        <span className="tick-flip-card">
          <Half side="front" value={value} />
          <Half side="back" value={value} />
        </span>
      </span>
    </span>
  );
}
