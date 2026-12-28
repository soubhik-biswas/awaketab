import '@fontsource-variable/hanken-grotesk/wght.css';
import '@fontsource-variable/inter/opsz.css';
import '@fontsource/ibm-plex-serif/latin-300.css';
import '@fontsource/ibm-plex-serif/latin-300-italic.css';
import './styles/tokens.css';
import './styles/base.css';
import { LazyMotion, MotionConfig } from 'motion/react';
import { StrictMode, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

const loadMotion = () => import('./motion-features').then((features) => features.default);

// The mark: a faint full track, the bold 300° arc from 12 o'clock and the bead on its end.
function MarkShape({ bead }: { bead: string }) {
  return (
    <>
      <circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" strokeOpacity=".22" strokeWidth="4" />
      <path d="M16 5 A11 11 0 1 1 6.47 10.5" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <circle cx="6.47" cy="10.5" r="4.6" fill={bead} />
    </>
  );
}

// The bead is green only while the browser has confirmed the screen is awake.
export function Logo({ awake = false }: { awake?: boolean }) {
  return (
    <>
      <svg width={28} height={28} viewBox="0 0 32 32" aria-hidden="true" className="at-mark">
        <MarkShape bead={awake ? 'var(--at-awake)' : 'var(--at-ink-2)'} />
      </svg>
      <span>
        <b>Awake</b>Tab
      </span>
    </>
  );
}

// The toolbar button at twice its size, with the badge the browser draws over it.
export function ToolbarIcon({ badge }: { badge: string }) {
  const width = badge.length > 2 ? 18 : 14;
  return (
    <svg width={56} height={56} viewBox="0 0 28 28" aria-hidden="true" className="at-mark">
      <g transform="translate(6 6) scale(.5)">
        <MarkShape bead="var(--at-ink-2)" />
      </g>
      <rect x={28 - width} y="16" width={width} height="12" rx="3" fill="var(--at-badge)" />
      <text
        x={28 - width / 2}
        y="25.3"
        textAnchor="middle"
        fontSize="9.5"
        fontWeight="700"
        fontFamily="var(--at-font-sans)"
        fill="var(--at-on-badge)"
      >
        {badge}
      </text>
    </svg>
  );
}

const ICONS = {
  options: (
    <>
      <path d="M20 7h-9M14 17H5" />
      <circle cx="17" cy="17" r="3" />
      <circle cx="7" cy="7" r="3" />
    </>
  ),
  open: <path d="M7 7h10v10M7 17 17 7" />,
  play: <polygon points="6 3 20 12 6 21 6 3" fill="currentColor" />,
  pause: (
    <>
      <rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" />
      <rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" />
    </>
  ),
  stop: <rect width="18" height="18" x="3" y="3" rx="2" fill="currentColor" />,
  again: <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20" />
    </>
  ),
  plus: <path d="M5 12h14M12 5v14" />,
  alert: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 8v4M12 16h.01" />
    </>
  ),
  recent: <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M12 7v5l4 2" />,
  check: <path d="M20 6 9 17l-5-5" />,
} satisfies Record<string, ReactNode>;

// Lucide's shapes, drawn here so the extension needs no icon package.
export function Icon({ name, size = 20, stroke = 1.75 }: { name: keyof typeof ICONS; size?: number; stroke?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="at-icon"
    >
      {ICONS[name]}
    </svg>
  );
}

export type TSign =
  'idle' | 'starting' | 'running' | 'fallback' | 'paused' | 'needsyou' | 'blocked' | 'unsupported' | 'ended';

const TONE: Record<TSign, string> = {
  idle: 'var(--at-edge)',
  starting: 'var(--at-edge)',
  running: 'var(--at-awake)',
  fallback: 'var(--at-awake)',
  paused: 'var(--at-paused)',
  needsyou: 'var(--at-paused)',
  blocked: 'var(--at-blocked)',
  unsupported: 'var(--at-info)',
  ended: 'var(--at-edge)',
};

const SHAPE: Record<TSign, ReactNode> = {
  idle: <circle cx="12" cy="12" r="8" />,
  starting: <circle cx="12" cy="12" r="8" strokeDasharray="4.2 6" />,
  running: (
    <>
      <circle cx="12" cy="12" r="7" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="10.4" strokeWidth="1.6" opacity=".55" />
    </>
  ),
  fallback: (
    <>
      <rect x="2.5" y="5" width="19" height="14" rx="3.5" fill="currentColor" stroke="none" />
      <path d="M10 9l5 3-5 3z" fill="var(--hole)" stroke="var(--hole)" strokeWidth="1" />
    </>
  ),
  paused: <path d="M8 5v14M16 5v14" strokeWidth="4.5" />,
  needsyou: (
    <path
      d="M21 13v2a7 7 0 0 1-7 7h-1.5a7 7 0 0 1-5.2-2.3L3.6 15.4a1.8 1.8 0 0 1 2.7-2.4L8.2 15V4.6a1.9 1.9 0 0 1 3.8 0V11l6.6 1.1A2.6 2.6 0 0 1 21 14.6z"
      fill="currentColor"
      strokeWidth="1.6"
    />
  ),
  blocked: (
    <>
      <path d="M8 2.5h8L21.5 8v8L16 21.5H8L2.5 16V8z" fill="currentColor" stroke="none" />
      <path d="M8.8 8.8l6.4 6.4M15.2 8.8l-6.4 6.4" stroke="var(--hole)" />
    </>
  ),
  unsupported: (
    <>
      <path d="M12 2.8 21.2 12 12 21.2 2.8 12z" />
      <path d="M12 8.5v4.2M12 15.8v.1" />
    </>
  ),
  ended: <path d="M20.5 14.2A8.6 8.6 0 1 1 9.8 3.5a6.8 6.8 0 0 0 10.7 10.7z" fill="currentColor" strokeWidth="1.6" />,
};

// The state's own shape, the same nine as on the website. It always stands beside the status words.
export function Sign({ state, size = 22 }: { state: TSign; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="at-sign"
      style={{ color: TONE[state] }}
    >
      {SHAPE[state]}
    </svg>
  );
}

export interface ILight {
  p: number;
  slat: number;
  glow: number;
}

// `time` is how long the next move of the light takes, as a CSS duration.
export function Light({ p, slat, glow, time }: ILight & { time: string }) {
  return (
    <div
      className="at-light"
      aria-hidden="true"
      style={{ '--p': p, '--slat': slat, '--glow': glow, '--light-time': time } as CSSProperties}
    >
      <i />
    </div>
  );
}

// A clock that ticks on the second, for the face and the minutes in the status.
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    let id = 0;
    const tick = () => {
      setNow(Date.now());
      id = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    };
    id = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    return () => {
      window.clearTimeout(id);
    };
  }, []);
  return now;
}

export function secondsSinceMidnight(at: number): number {
  const d = new Date(at);
  return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
}

export function mount(node: ReactNode): void {
  const root = document.getElementById('root');
  if (!root) return;
  createRoot(root).render(
    <StrictMode>
      <LazyMotion features={loadMotion} strict>
        <MotionConfig reducedMotion="user" transition={{ duration: 0.22, ease: [0.2, 0.8, 0.25, 1] }}>
          {node}
        </MotionConfig>
      </LazyMotion>
    </StrictMode>,
  );
}
