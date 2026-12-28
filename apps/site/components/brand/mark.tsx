import { cn } from 'cn';

type TMarkTone = 'auto' | 'dark' | 'light' | 'brand' | 'mono-ink' | 'mono-white';
type TMarkLamp = 'awake' | 'paused' | 'blocked' | 'ended' | 'info' | 'off';
type TMarkLockup = 'mark' | 'horizontal' | 'stacked';
export type TAppMarkState =
  'idle' | 'starting' | 'running' | 'fallback' | 'paused' | 'needsyou' | 'blocked' | 'unsupported' | 'ended';

interface IMarkProps {
  size?: number;
  tone?: TMarkTone;
  lampState?: TMarkLamp;
  glow?: boolean;
  lockup?: TMarkLockup;
  small?: boolean;
  className?: string;
  label?: string;
}

interface IAppMarkProps {
  state?: TAppMarkState;
  size?: number;
  wordSize?: number;
  word?: boolean;
  className?: string;
  label?: string;
}

// A fixed tone takes its colours from that theme's tokens, whatever the page around it uses.
const TONE: Record<TMarkTone, string> = {
  auto: 'text-ink',
  dark: 'dark text-ink',
  light: 'light text-ink',
  brand: 'light text-ink',
  'mono-ink': 'light text-ink',
  'mono-white': 'light text-on-action',
};

const BEAD: Record<TMarkLamp, string> = {
  awake: 'var(--awake)',
  paused: 'var(--paused)',
  blocked: 'var(--blocked)',
  ended: 'var(--edge)',
  info: 'var(--info)',
  off: 'var(--edge)',
};

// Green is only for a wake lock the browser has confirmed.
const STATE_BEAD: Record<TAppMarkState, TMarkLamp> = {
  idle: 'off',
  starting: 'off',
  running: 'awake',
  fallback: 'awake',
  paused: 'paused',
  needsyou: 'paused',
  blocked: 'blocked',
  unsupported: 'info',
  ended: 'ended',
};

// The mark on its 32 grid: a faint full track (time used), the 300° arc from 12 o'clock (time left) and the bead on
// the arc's end (now).
function MarkSvg({ size, bead, label }: { size: number; bead: string; label?: string | undefined }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      role={label ? 'img' : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className="shrink-0"
    >
      <circle cx={16} cy={16} r={11} fill="none" stroke="currentColor" strokeOpacity={0.22} strokeWidth={4} />
      <path d="M16 5 A11 11 0 1 1 6.47 10.5" fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" />
      <circle
        cx={6.47}
        cy={10.5}
        r={4.6}
        style={{ fill: bead }}
        className="[transition:fill_var(--time-quick)_var(--ease-out)]"
      />
    </svg>
  );
}

function Wordmark({ size }: { size: number }) {
  return (
    <span
      style={{ fontSize: size }}
      className="font-sans leading-none font-bold tracking-[-0.01em] whitespace-nowrap text-current"
    >
      Awake<span className="font-medium">Tab</span>
    </span>
  );
}

export function Mark({
  size = 120,
  tone = 'dark',
  lampState = 'off',
  lockup = 'mark',
  className,
  label = 'AwakeTab',
}: IMarkProps) {
  const mono = tone === 'brand' || tone.startsWith('mono');
  const bead = mono ? 'currentColor' : BEAD[lampState];
  if (lockup === 'mark')
    return (
      <span className={cn('inline-flex', TONE[tone], className)}>
        <MarkSvg size={size} bead={bead} label={label} />
      </span>
    );
  const stacked = lockup === 'stacked';
  return (
    <span
      className={cn('inline-flex items-center', stacked && 'flex-col', TONE[tone], className)}
      style={{ gap: Math.round(size * (stacked ? 0.14 : 0.33)) }}
      role="img"
      aria-label={label}
    >
      <MarkSvg size={size} bead={bead} />
      <Wordmark size={Math.round(size * (stacked ? 0.42 : 0.73))} />
    </span>
  );
}

// The timer's mark and name. The bead repeats the state; the words beside it carry it.
export function AppMark({ state = 'idle', size = 28, wordSize = 19, word = true, className, label }: IAppMarkProps) {
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-2.5 text-ink', className)}>
      <MarkSvg size={size} bead={BEAD[STATE_BEAD[state]]} />
      {word ? <Wordmark size={wordSize} /> : <span className="sr-only">{label ?? 'AwakeTab'}</span>}
    </span>
  );
}
