'use client';

import {
  createWakeLock,
  type IWakeLockHandle,
  type IWakeLockLike,
  type TLockReason,
  type TLockState,
} from '@awaketab/wake';
import { Eye, EyeOff } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Sign } from '@/components/daylight/sign';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { useMounted } from '@/lib/surfaces/hooks';
import { cn } from '@/lib/utils';
import type { TWakeState } from '@/lib/wake';

const STATES: ReadonlyArray<readonly [TLockState, TWakeState]> = [
  ['idle', 'idle'],
  ['requesting', 'starting'],
  ['held', 'running'],
  ['lost', 'needsyou'],
  ['denied', 'blocked'],
  ['unsupported', 'unsupported'],
  ['fallback', 'fallback'],
];
const BROWSERS = ['real', 'refuses', 'none'] as const;
type TBrowser = (typeof BROWSERS)[number];
const LOG_MAX = 8;

export interface ILockDemoLabels {
  title: string;
  browser: string;
  browsers: Record<TBrowser, string>;
  states: string;
  state: Record<TLockState, string>;
  hide: string;
  show: string;
  log: string;
  empty: string;
}

interface IEntry {
  key: number;
  at: number;
  from: TLockState;
  to: TLockState;
  reason: TLockReason;
  advice: string | null;
}

interface IDemo {
  lock: IWakeLockHandle;
  hide: (hidden: boolean) => void;
}

const realLock = (): WakeLock | null =>
  typeof navigator !== 'undefined' && 'wakeLock' in navigator ? navigator.wakeLock : null;

// The real library on the page's own document, except that the demo can say the tab is hidden and, as a browser
// does then, take the lock away.
function openDemo(browser: TBrowser): IDemo {
  let hidden = false;
  let sentinel: WakeLockSentinel | null = null;
  const heard = new Set<EventListener>();
  const page = new Proxy(document, {
    get(target, key) {
      if (key === 'visibilityState') return hidden ? 'hidden' : target.visibilityState;
      if (key === 'addEventListener')
        return (type: string, listener: EventListener) => {
          if (type === 'visibilitychange') heard.add(listener);
          target.addEventListener(type, listener);
        };
      if (key === 'removeEventListener')
        return (type: string, listener: EventListener) => {
          if (type === 'visibilitychange') heard.delete(listener);
          target.removeEventListener(type, listener);
        };
      const value: unknown = Reflect.get(target, key, target);
      return typeof value === 'function' ? (value.bind(target) as unknown) : value;
    },
  });
  const native = realLock();
  const api: IWakeLockLike | null =
    browser === 'none' || (browser === 'real' && !native)
      ? null
      : {
          request: async (type) => {
            if (browser === 'refuses' || !native) throw new DOMException('Refused by the demo', 'NotAllowedError');
            sentinel = await native.request(type);
            return sentinel;
          },
        };
  return {
    lock: createWakeLock({ wakeLock: api, document: page }),
    hide: (next) => {
      hidden = next;
      const tell = () => heard.forEach((listener) => listener(new Event('visibilitychange')));
      if (next && sentinel && !sentinel.released) void sentinel.release().then(tell);
      else tell();
    },
  };
}

const time = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit', second: '2-digit' });

// One pretend or real browser. Choosing another one opens a new lock, so nothing is carried over.
function Demo({ browser, labels }: { browser: TBrowser; labels: ILockDemoLabels }) {
  const [state, setState] = useState<TLockState | null>(null);
  const [log, setLog] = useState<readonly IEntry[]>([]);
  const [hidden, setHidden] = useState(false);
  const demo = useRef<IDemo | null>(null);
  const mounted = useMounted();

  useEffect(() => {
    const own = openDemo(browser);
    demo.current = own;
    let key = 0;
    own.lock.on('change', ({ from, to, reason, advice, at }) => {
      setState(to);
      key += 1;
      const entry: IEntry = { key, at, from, to, reason, advice: advice ?? null };
      setLog((entries) => [entry, ...entries].slice(0, LOG_MAX));
    });
    return () => {
      own.lock.destroy();
      demo.current = null;
    };
  }, [browser]);

  const without = browser === 'none' || (browser === 'real' && mounted && !realLock());
  const now = state ?? (without ? 'unsupported' : 'idle');
  const on = now === 'held' || now === 'fallback';
  const canRequest = !hidden && !on && now !== 'requesting';
  const canRelease = on || now === 'requesting' || now === 'lost';
  const canHide = hidden || on;

  return (
    <div className="grid gap-8 min-[1000px]:grid-cols-[7fr_5fr] min-[1000px]:gap-18">
      <ol role="list" aria-label={labels.states} className="m-0 list-none p-0">
        {STATES.map(([id, sign]) => {
          const current = id === now;
          return (
            <li
              key={id}
              aria-current={current || undefined}
              className={cn(
                'grid min-h-12 grid-cols-[24px_108px_minmax(0,1fr)] items-center gap-3 border-t border-line px-3 py-2',
                current &&
                  'rounded-control border-transparent bg-sheet inset-ring-2 inset-ring-ink [--hole:var(--sheet)]',
              )}
            >
              <Sign state={sign} className={cn('size-5', !current && 'text-ink-2')} />
              <code className={cn('font-mono type-small', current ? 'font-bold' : 'font-medium')}>{id}</code>
              <span className="type-small">{labels.state[id]}</span>
            </li>
          );
        })}
      </ol>
      <div className="min-w-0">
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant="secondary"
            aria-disabled={!canRequest}
            onClick={() => {
              if (canRequest) void demo.current?.lock.request();
            }}
          >
            <code className="font-mono">request()</code>
          </Button>
          <Button
            type="button"
            variant="secondary"
            aria-disabled={!canRelease}
            onClick={() => {
              if (canRelease) void demo.current?.lock.release();
            }}
          >
            <code className="font-mono">release()</code>
          </Button>
          <Button
            type="button"
            variant="secondary"
            aria-disabled={!canHide}
            onClick={() => {
              if (!canHide) return;
              demo.current?.hide(!hidden);
              setHidden(!hidden);
            }}
          >
            {hidden ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
            {hidden ? labels.show : labels.hide}
          </Button>
        </div>
        <h3 className="m-0 mt-6 mb-2 type-subhead">{labels.log}</h3>
        <div role="log" aria-label={labels.log} className="min-h-40 type-small">
          {log.length === 0 && <p className="m-0 border-t border-line py-3 text-ink-2">{labels.empty}</p>}
          {log.map((e) => (
            <p
              key={e.key}
              className="m-0 grid grid-cols-[92px_minmax(0,1fr)] gap-x-3 border-t border-line py-3 wrap-anywhere"
            >
              <time dateTime={new Date(e.at).toISOString()}>{time.format(e.at)}</time>
              <code className="font-mono font-medium">
                {e.from} → <b>{e.to}</b>
              </code>
              <span className="col-start-2 text-ink-2">{e.advice ? `${e.reason} · ${e.advice}` : e.reason}</span>
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LockDemo({ labels }: { labels: ILockDemoLabels }) {
  const id = useId();
  const [browser, setBrowser] = useState<TBrowser>('real');
  return (
    <>
      <div className="mb-6 grid gap-5 min-[600px]:grid-cols-[minmax(0,1fr)_300px] min-[600px]:items-end">
        <h2 className="m-0 type-heading">{labels.title}</h2>
        <div className="grid gap-2 [&_[data-slot=native-select-wrapper]]:w-full">
          <Label htmlFor={id}>{labels.browser}</Label>
          <NativeSelect
            id={id}
            value={browser}
            onChange={(e) => {
              const next = BROWSERS.find((b) => b === e.target.value);
              if (next) setBrowser(next);
            }}
          >
            {BROWSERS.map((b) => (
              <NativeSelectOption key={b} value={b}>
                {labels.browsers[b]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      </div>
      <Demo key={browser} browser={browser} labels={labels} />
    </>
  );
}
