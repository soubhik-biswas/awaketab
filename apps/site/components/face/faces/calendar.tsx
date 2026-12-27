import type { CSSProperties } from 'react';
import { BLACK, NAVY, onAccent, themed, type TThemed } from '../art';
import { fitSize, moves, parts, Swap, type TPlay } from '../change';
import { D, EndLine, type IDrawProps, L, lmin, PLATE } from '../kit';

const W = 196;
const H = 212;
const HEAD = 48;

const PAGE: TThemed<{ page: string; under: string; ring: string; shadow: string }> = {
  light: {
    page: 'linear-gradient(180deg, #FFFFFF, #F6F6FA)',
    under: '#DFE2EB',
    ring: '#8B93A8',
    shadow: `0 20px 34px ${NAVY(0.16)}, 0 0 0 1px ${NAVY(0.1)}`,
  },
  dark: {
    page: 'linear-gradient(180deg, #232733, #1A1D26)',
    under: '#12141B',
    ring: '#7C8496',
    shadow: `0 24px 40px ${BLACK(0.55)}, 0 0 0 1px #303542`,
  },
  oled: { page: '#0B0D12', under: '#050609', ring: '#5C6475', shadow: '0 0 0 1px #252A36' },
};

// The page lets go at one corner and falls off the block, showing the next minute already printed under it.
const tear: TPlay = (_, old) => {
  old.animate(
    [
      { transform: 'none', opacity: 1 },
      { transform: 'translate(6px, 14px) rotate(5deg)', opacity: 1, offset: 0.35 },
      { transform: 'translate(34px, 130px) rotate(19deg)', opacity: 0 },
    ],
    { duration: 1100, easing: 'cubic-bezier(.4,0,.7,1)' },
  );
};

// A tear-off block with a page for every minute.
export default function Calendar({ m }: IDrawProps) {
  const { a, b } = parts(m);
  const c = themed(m.theme, PAGE);
  const under: CSSProperties = {
    position: 'absolute',
    height: H,
    borderRadius: 20,
    background: c.under,
    boxShadow: c.shadow,
  };
  const page = (v: string) => (
    <span
      style={{
        display: 'block',
        width: W,
        height: H,
        borderRadius: 20,
        overflow: 'hidden',
        background: c.page,
        boxShadow: `inset 0 0 0 1px ${m.night ? '#303542' : NAVY(0.08)}`,
      }}
    >
      <span
        style={{
          display: 'flex',
          height: HEAD,
          alignItems: 'flex-end',
          justifyContent: 'center',
          paddingBottom: 8,
          background: m.accent,
          color: onAccent(m.night),
        }}
      >
        <span className={L} style={{ fontSize: lmin(16), fontWeight: 700, lineHeight: 1.1, whiteSpace: 'nowrap' }}>
          {m.topWord}
        </span>
      </span>
      <span
        style={{
          display: 'flex',
          height: 122,
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: fitSize(v, 116, 172),
          fontWeight: 800,
          letterSpacing: '-0.04em',
          lineHeight: 1,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {v}
      </span>
    </span>
  );
  return (
    <>
      <div className={D} style={{ ...under, left: 180 - W / 2 + 8, top: 38, width: W - 16 }} />
      <div className={D} style={{ ...under, left: 180 - W / 2 + 4, top: 33, width: W - 8 }} />
      <div
        className={PLATE}
        style={{
          position: 'absolute',
          left: 180 - W / 2,
          top: 26,
          width: W,
          height: H,
          borderRadius: 20,
          boxShadow: c.shadow,
        }}
      >
        <Swap v={a} on={moves(m)} play={tear} render={page} style={{ display: 'block' }} />
        {b && (
          <span
            style={{
              position: 'absolute',
              left: 0,
              top: 168,
              width: W,
              textAlign: 'center',
              fontSize: 28,
              fontWeight: 600,
              lineHeight: 1,
              color: m.accent,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            :{b}
          </span>
        )}
        {[48, W - 60].map((x) => (
          <span
            key={x}
            className={D}
            style={{
              position: 'absolute',
              left: x,
              top: -12,
              width: 12,
              height: 28,
              borderRadius: 6,
              background: `linear-gradient(90deg, ${c.ring}, #EEF0F5 45%, ${c.ring})`,
            }}
          />
        ))}
      </div>
      <div style={{ position: 'absolute', left: 0, top: 266, width: 360, textAlign: 'center' }}>
        <EndLine m={m} px={15} />
      </div>
    </>
  );
}
