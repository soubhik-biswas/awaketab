import { ImageResponse } from 'next/og';
import type { NextRequest } from 'next/server';

const SIZE = { width: 1200, height: 630 } as const;
// The light theme of globals.css, written out because the image renderer cannot read CSS variables.
const WALL = '#C2C9D4';
const WALL_HI = '#D5DAE2';
const SUN = '#FDFAF2';
const INK = '#11151C';
const INK_2 = '#39414E';

const SCRIPT: Record<string, string> = { ja: 'Noto Sans JP', zh: 'Noto Sans SC', hi: 'Noto Sans Devanagari' };

// A subset of one Google font with just the card's glyphs; without a user agent Google serves TrueType.
async function font(family: string, axes: string, text: string): Promise<ArrayBuffer | null> {
  try {
    const q = `family=${encodeURIComponent(family)}:${axes}&text=${encodeURIComponent(text)}`;
    const css = await (await fetch(`https://fonts.googleapis.com/css2?${q}`)).text();
    const url = /src: url\((.+?)\) format\('(?:opentype|truetype)'\)/u.exec(css)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

const clip = (value: string | null, max: number): string => (value ?? '').slice(0, max);

// Window light on the wall: panes leaning 9 degrees, each crossed by the bar of its window.
const LEAN = Math.round(Math.tan((9 * Math.PI) / 180) * SIZE.height);
const PANE = 270;
const BAR = 24;
const CROSS = { top: 277, bottom: 299 } as const;
const at = (x: number, y: number): string => `${String(Math.round(x + LEAN * (1 - y / SIZE.height)))},${String(y)}`;
const pane = (x: number, top: number, bottom: number): string =>
  [at(x, top), at(x + PANE, top), at(x + PANE, bottom), at(x, bottom)].join(' ');

function Light({ from }: { from: number }) {
  const starts = Array.from({ length: 3 }, (_, i) => from + i * (PANE + BAR));
  return (
    <svg
      width={SIZE.width}
      height={SIZE.height}
      viewBox={`0 0 ${String(SIZE.width)} ${String(SIZE.height)}`}
      style={{ position: 'absolute', left: 0, top: 0 }}
    >
      {starts.map((x) => (
        <polygon key={`t${String(x)}`} points={pane(x, 0, CROSS.top)} fill={SUN} opacity={0.93} />
      ))}
      {starts.map((x) => (
        <polygon key={`b${String(x)}`} points={pane(x, CROSS.bottom, SIZE.height)} fill={SUN} opacity={0.93} />
      ))}
    </svg>
  );
}

// The length of a shared session as the ready clock writes it.
function digits(minutes: number): string {
  if (minutes === 0) return 'No end';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${String(h)}:${String(m).padStart(2, '0')}:00` : `${String(m)}:00`;
}

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const template = q.get('v') === 'use' ? 'use' : q.get('v') === 'shared' ? 'shared' : 'guide';
  const kicker = clip(q.get('k'), 48);
  const title = clip(q.get('h'), 90) || 'Keep this screen awake.';
  const sub = clip(q.get('d'), 80);
  const minutes = Math.max(0, Math.min(1440, Number(q.get('n') ?? '45') || 0));
  const script = SCRIPT[q.get('l') ?? ''];
  const time = template === 'shared' ? digits(minutes) : null;
  const text = `AwakeTab${kicker}${title}${sub}${time ?? ''}awaketab.com·`;
  const loaded = await Promise.all([
    ...([500, 600, 700] as const).map((weight) =>
      font('Hanken Grotesk', `wght@${String(weight)}`, text).then((data) =>
        data ? { name: 'Hanken Grotesk', data, weight } : null,
      ),
    ),
    ...(script
      ? ([500, 700] as const).map((weight) =>
          font(script, `wght@${String(weight)}`, text).then((data) => (data ? { name: script, data, weight } : null)),
        )
      : []),
  ]);
  const fonts = loaded.filter((f) => f !== null).map((f) => ({ style: 'normal' as const, ...f }));
  const long = title.length > 40;
  return new ImageResponse(
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        backgroundImage: `linear-gradient(180deg, ${WALL_HI}, ${WALL})`,
        color: INK,
        fontFamily: script ? `'Hanken Grotesk', '${script}'` : 'Hanken Grotesk',
      }}
    >
      <Light from={template === 'use' ? 520 : template === 'shared' ? 610 : 760} />
      <div style={{ position: 'absolute', left: 72, top: 60, display: 'flex', alignItems: 'center', gap: 14 }}>
        <svg width="42" height="42" viewBox="0 0 32 32">
          <circle cx="16" cy="16" r="11" fill="none" stroke={INK} strokeOpacity="0.22" strokeWidth="4" />
          <path d="M16 5 A11 11 0 1 1 6.47 10.5" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
          <circle cx="6.47" cy="10.5" r="4.6" fill={INK_2} />
        </svg>
        <span style={{ fontSize: 34, fontWeight: 700, letterSpacing: -0.7 }}>
          Awake<span style={{ fontWeight: 500 }}>Tab</span>
        </span>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 72,
          top: time ? 150 : 168,
          width: time ? 1056 : 900,
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        {kicker ? <span style={{ fontSize: 28, fontWeight: 600, color: INK_2 }}>{kicker}</span> : null}
        <span
          style={{
            fontSize: time ? 46 : long ? 68 : 84,
            lineHeight: 1.04,
            fontWeight: 600,
            letterSpacing: time ? -1.2 : long ? -2 : -2.6,
          }}
        >
          {title}
        </span>
        {time ? (
          <span style={{ marginTop: 6, fontSize: 210, lineHeight: 1, fontWeight: 500, letterSpacing: -9 }}>{time}</span>
        ) : null}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 72,
          bottom: 56,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          fontSize: 28,
          fontWeight: 500,
        }}
      >
        {sub ? <span>{sub}</span> : null}
        {sub ? <span>·</span> : null}
        <span style={{ fontWeight: 600 }}>awaketab.com</span>
      </div>
    </div>,
    {
      ...SIZE,
      ...(fonts.length > 0 ? { fonts } : {}),
      headers: { 'cache-control': 'public, max-age=86400, s-maxage=31536000, immutable' },
    },
  );
}
