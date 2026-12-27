import { useId } from 'react';
import { CARD_SHADOW, themed, type TThemed } from '../art';
import { Status } from '../change';
import { DOT_COLS, DOT_FONT, DOT_ROWS, dotLayout } from '../dot-font';
import { EndLine, type IDrawProps, PLATE } from '../kit';

const PANEL: TThemed<{ ground: string; off: string }> = {
  light: { ground: 'linear-gradient(180deg, #FFFFFF, #F1F2F7)', off: '#E1E3EC' },
  dark: { ground: 'linear-gradient(180deg, #0D0F15, #08090D)', off: '#1B1E28' },
  oled: { ground: '#000000', off: '#11141B' },
};
const W = 336;
const H = 150;

// A panel of round lamps; the ones a figure needs fade up as the others fade down.
export default function DotMatrix({ m }: IDrawProps) {
  const id = useId();
  const text = m.digits === '∞' ? '--:--' : m.digits;
  const { cols, cells } = dotLayout(text);
  // A column of unlit lamps stays either side of the reading.
  const p = Math.min(11.6, (W - 20) / (cols + 2));
  const rows = Math.floor((H - 16) / p);
  const across = Math.floor((W - 16) / p);
  const odd = (across - cols) % 2;
  const nx = across - odd;
  const x0 = (W - nx * p) / 2;
  const y0 = (H - rows * p) / 2;
  const cx = (nx - cols) / 2;
  const cy = Math.round((rows - DOT_ROWS) / 2);
  const { ground, off } = themed(m.theme, PANEL);
  const at = (c: number, r: number) => ({ cx: x0 + (cx + c + 0.5) * p, cy: y0 + (cy + r + 0.5) * p, r: p * 0.4 });
  return (
    <>
      <Status m={m} style={{ position: 'absolute', left: 0, top: 38, width: 360 }} />
      <div
        className={PLATE}
        style={{
          position: 'absolute',
          left: 12,
          top: 78,
          width: W,
          height: H,
          borderRadius: 22,
          background: ground,
          boxShadow: CARD_SHADOW[m.theme],
        }}
      >
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: 'block' }} aria-hidden="true">
          <pattern id={id} x={x0} y={y0} width={p} height={p} patternUnits="userSpaceOnUse">
            <circle cx={p / 2} cy={p / 2} r={p * 0.36} style={{ fill: off }} />
          </pattern>
          <rect x={x0} y={y0} width={nx * p} height={rows * p} fill={`url(#${id})`} />
          {cells.map(({ ch, x, back }) =>
            ch === ':' ? (
              <g key={back} className="afx-blink" style={{ fill: m.accent }}>
                <circle {...at(x, 2)} />
                <circle {...at(x, 4)} />
              </g>
            ) : (
              <g key={back} style={{ fill: m.accent }}>
                {Array.from({ length: DOT_COLS * DOT_ROWS }, (_, i) => {
                  const c = i % DOT_COLS;
                  const r = Math.floor(i / DOT_COLS);
                  return (
                    <circle
                      key={i}
                      {...at(x + c, r)}
                      style={{ opacity: DOT_FONT[ch]?.[r]?.[c] === '1' ? 1 : 0, transition: 'opacity .4s ease-out' }}
                    />
                  );
                })}
              </g>
            ),
          )}
        </svg>
      </div>
      <div style={{ position: 'absolute', left: 0, top: 246, width: 360, textAlign: 'center' }}>
        <EndLine m={m} px={15} />
      </div>
    </>
  );
}
