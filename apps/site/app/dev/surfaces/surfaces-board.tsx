'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { EmbedWidget, type IEmbedWidgetProps } from '@/components/embed/embed-widget';
import { KitchenTimers } from '@/components/embed/kitchen-timers';
import { KioskPage } from '@/components/kiosk/kiosk-page';
import { MiniClock } from '@/components/pip/mini-clock';
import { PipLauncher } from '@/components/pip/pip-launcher';
import { SegmentedControl } from '@/components/product/segmented-control';
import { LiveWidgets } from '@/components/widgets/widget-sync';
import { WidgetLarge, WidgetQuickStart, WidgetScreen, WidgetSmall } from '@/components/widgets/widget-tiles';
import { formatClock } from '@/lib/embed/clock';
import type { ICookTimer } from '@/lib/embed/timers';
import { surfaceView } from '@/lib/surfaces/session';
import type { TWakeState } from '@/lib/wake';

type TBoardTheme = 'light' | 'dark' | 'oled';

const START = 11 * 3600 + 48 * 60;

// The design's session: 38:12 left of an hour, counting down from 11:48 AM.
function useBoardClock() {
  const [tick, setTick] = useState(0);
  const [extra, setExtra] = useState(0);
  const [midnight] = useState(() => new Date().setHours(0, 0, 0, 0));
  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), 1000);
    return () => window.clearInterval(id);
  }, []);
  return {
    now: midnight + (START + tick) * 1000,
    remain: Math.max(0, 2292 + extra - tick),
    extend: () => setExtra((e) => e + 900),
  };
}

function boardView(state: TWakeState, now: number, remain: number) {
  return surfaceView({
    state,
    now,
    totalSec: 3600,
    endsAt: now + remain * 1000,
    pausedAt: null,
    pauseReason: state === 'paused' ? 'hidden' : null,
    endedAt: state === 'ended' ? now : null,
    mode: state === 'fallback' ? 'video' : 'native',
  });
}

function Board({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col items-start gap-6 border-t border-line pt-8">
      <h2 className="m-0 type-heading">{title}</h2>
      {children}
    </section>
  );
}

const noop = () => undefined;

const EMBED: IEmbedWidgetProps = {
  mode: 'cook',
  size: 'compact',
  theme: 'light',
  state: 'running',
  until: '12:26 PM',
  digits: '38:12',
  line: 'Works while this page is visible',
  onMain: noop,
  onPause: noop,
};

const EMBED_STATES: Array<[string, Partial<IEmbedWidgetProps>]> = [
  ['Ready', { state: 'idle', digits: '00:00' }],
  ['Starting', { state: 'starting', digits: '00:00' }],
  ['Awake', { state: 'running' }],
  ['Video', { state: 'fallback' }],
  ['Paused', { state: 'paused', left: '38 min' }],
  ['Needs a tap', { state: 'needsyou' }],
  ['Not allowed by the site', { state: 'blocked', reason: 'policy', fix: '/help' }],
  ['Not supported', { state: 'unsupported', fix: '/help' }],
];

function EmbedBoard({ now, theme }: { now: number; theme: TBoardTheme }) {
  const timers: ICookTimer[] = [
    { id: 'a', name: 'Pasta', durationMs: 600_000, endsAt: now + 412_000, doneAt: null },
    { id: 'b', name: 'Oven', durationMs: 1_800_000, endsAt: now - 1000, doneAt: now - 1000 },
  ];
  return (
    <>
      <div className="grid w-full grid-cols-[repeat(auto-fill,minmax(min(320px,100%),1fr))] gap-6">
        {EMBED_STATES.map(([name, p]) => (
          <div key={name} className="flex flex-col gap-2">
            <span className="type-small font-semibold">{name}</span>
            <EmbedWidget {...EMBED} {...p} theme={theme} />
          </div>
        ))}
      </div>
      <EmbedWidget
        {...EMBED}
        theme={theme}
        size="full"
        timers={
          <KitchenTimers timers={timers} now={now} format={formatClock} onAdd={noop} onRename={noop} onRemove={noop} />
        }
      />
      <EmbedWidget {...EMBED} theme={theme} mode="clock" size="full" digits="11:48 AM" />
      <EmbedWidget {...EMBED} theme={theme} mode="minimal" size="full" state="idle" />
    </>
  );
}

export function SurfacesBoard() {
  const { now, remain, extend } = useBoardClock();
  const [theme, setTheme] = useState<TBoardTheme>('light');
  const view = boardView('running', now, remain);
  return (
    <main className="min-h-dvh bg-sheet text-ink [--hole:var(--sheet)]">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-14 px-5 py-14 min-[600px]:px-10 min-[1200px]:px-24">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <h1 className="m-0 type-title">Mini clock, widgets and wall display</h1>
          <SegmentedControl
            aria-label="Theme of the parts"
            className="w-full max-w-80"
            value={theme}
            onValueChange={(v) => setTheme(v === 'dark' || v === 'oled' ? v : 'light')}
            options={[
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
              { value: 'oled', label: 'OLED' },
            ]}
          />
        </header>

        <Board title="Mini clock">
          <PipLauncher />
          <div className="flex flex-wrap gap-6">
            {(['running', 'fallback', 'paused', 'needsyou', 'blocked', 'ended', 'idle'] as const).map((s) => (
              <MiniClock key={s} view={boardView(s, now, remain)} theme={theme} />
            ))}
          </div>
        </Board>

        <Board title="Widgets">
          <WidgetScreen>
            <WidgetLarge view={view} theme={theme} label="Kitchen" onExtend={extend} />
            <WidgetSmall view={view} theme={theme} />
            <WidgetQuickStart theme={theme} />
          </WidgetScreen>
          <p className="m-0 type-small text-ink-2">Live, from this tab:</p>
          <LiveWidgets />
        </Board>

        <Board title="Website widget">
          <EmbedBoard now={now} theme={theme} />
        </Board>
      </div>
      <KioskPage />
    </main>
  );
}
