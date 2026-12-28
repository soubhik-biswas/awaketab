'use client';

import type { CSSProperties, ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Play, Square } from 'lucide-react';
import { Sign } from '@/components/daylight/sign';
import { WindowLight } from '@/components/daylight/window-light';
import type { TFaceTheme } from '@/components/face';
import { DOT, useSurfaceWords } from '@/components/pip/words';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { localeDial } from '@/lib/clock-format';
import { useWindowNow } from '@/lib/surfaces/hooks';
import { signOf, surfaceLight, surfaceView, type ISurfaceView } from '@/lib/surfaces/session';
import { widgetData, type IWidgetData } from '@/lib/surfaces/widgets';
import { isToolLang, type TToolLang } from '@/lib/tool/strings';
import type { TBlockReason } from '@/lib/tool/ui';

interface IWidgetAt {
  now: number;
  lang: TToolLang;
  fmt: 12 | 24;
  reason?: TBlockReason;
}

// The words of the three widgets, for the installed app and for the drawings below.
export function useWidgetData(): (view: ISurfaceView, at: IWidgetAt) => IWidgetData {
  const t = useTranslations('surfaces');
  const tw = useTranslations('surfaces.daylight.widgets');
  const tm = useTranslations('surfaces.daylight.mini');
  const words = useSurfaceWords();
  return (view, at) => {
    const w = words(view, at);
    const [status = '', ...rest] = w.status.split(DOT);
    return widgetData(view, {
      status,
      side: rest.join(DOT),
      left: t('widgets.left', { dur: w.left }),
      short: w.left,
      noEnd: tw('noEnd'),
      canSleep: tw('canSleep'),
      hour: tw('hour'),
      would: tw('would'),
      start: t('widgets.quick'),
      quick: tw('quick'),
      other: tw('other'),
      extend: t('widgets.extend'),
      resume: t('pip.resume'),
      stop: t('widgets.stop'),
      fix: tm('fix'),
    });
  };
}

interface ITileProps {
  view: ISurfaceView;
  theme: TFaceTheme;
  label?: string;
  onExtend?: () => void;
  onStop?: () => void;
  onResume?: () => void;
  onStart?: () => void;
  className?: string;
}

type TTileActions = Pick<ITileProps, 'onExtend' | 'onStop' | 'onResume' | 'onStart'>;

function useTile(view: ISurfaceView): IWidgetData {
  const locale = useLocale();
  const now = useWindowNow(null);
  const lang = isToolLang(locale) ? locale : 'en';
  return useWidgetData()(view, { now, lang, fmt: localeDial(lang) });
}

const runOf = (verb: IWidgetData['main']['verb'], a: TTileActions): (() => void) | undefined =>
  verb === 'extend'
    ? a.onExtend
    : verb === 'stop'
      ? a.onStop
      : verb === 'resume'
        ? a.onResume
        : verb === 'preset'
          ? a.onStart
          : undefined;

const VERB_ICON: Partial<Record<IWidgetData['main']['verb'], ReactNode>> = {
  stop: <Square className="fill-current" />,
  resume: <Play className="fill-current" />,
};

function Tile({
  view,
  theme,
  label,
  wide = false,
  className,
  children,
}: Pick<ITileProps, 'view' | 'theme' | 'label' | 'className'> & { wide?: boolean; children: ReactNode }) {
  const t = useTranslations('surfaces.daylight.widgets');
  return (
    <section
      aria-label={label || t('region')}
      className={cn(
        theme,
        'relative isolate flex h-[170px] flex-col overflow-hidden rounded-panel bg-[linear-gradient(100deg,var(--wall),var(--wall-hi))] p-3 text-ink [--light-bar:8px] [--light-slat:20px] [--light-soft:2px] [&>:not([data-slot=window-light])]:relative',
        wide ? 'w-[342px] max-w-full' : 'w-[160px]',
        className,
      )}
      style={{ '--hole': 'var(--wall-hi)' } as CSSProperties}
    >
      <WindowLight
        {...surfaceLight(view, 60)}
        style={{ '--w': wide ? '342px' : '160px', '--light-pane': wide ? '100px' : '56px' } as CSSProperties}
      />
      {children}
    </section>
  );
}

function Status({ view, text }: { view: ISurfaceView; text: string }) {
  return (
    <p className="flex min-w-0 items-center gap-2 text-[17px] leading-[1.25] font-semibold">
      <Sign state={signOf(view)} />
      <span className="min-w-0">{text}</span>
    </p>
  );
}

const READY = surfaceView({
  state: 'idle',
  now: 0,
  totalSec: 3600,
  endsAt: null,
  pausedAt: null,
  pauseReason: null,
  endedAt: null,
  mode: null,
});

const TIME = 'text-[32px] leading-[1.15] font-semibold tracking-[-0.025em] whitespace-nowrap';

function RunLine({ view }: { view: ISurfaceView }) {
  const p = `${Math.round(Math.max(0, surfaceLight(view, 60).p) * 100)}%`;
  return (
    <div
      aria-hidden="true"
      className={cn('relative mx-1 -mt-1 h-10 flex-none', view.awake ? 'text-awake' : 'text-paused')}
    >
      <span className="absolute inset-x-0 top-[21px] h-0.5 bg-ink-2" />
      <span
        className={cn(
          'absolute end-0 top-[17px] h-2.5 rounded-[5px]',
          view.awake ? 'bg-current' : 'bg-[repeating-linear-gradient(90deg,currentColor_0_14px,transparent_14px_22px)]',
        )}
        style={{ insetInlineStart: p }}
      />
      <span
        className="absolute top-3 -ms-2.5 size-5 rounded-full border-[5px] border-current bg-sheet"
        style={{ insetInlineStart: p }}
      />
    </div>
  );
}

// Large widget: the state, whole minutes and two buttons. No clock face, because the system redraws it only now and then.
export function WidgetLarge({ view, theme, label, className, ...actions }: ITileProps) {
  const d = useTile(view);
  return (
    <Tile view={view} theme={theme} label={label} wide className={className}>
      <div className="flex flex-none items-center justify-between gap-2">
        <Status view={view} text={d.status} />
        <span className="text-end text-[15px] leading-[1.25]">{d.side}</span>
      </div>
      <p className={cn('mt-1', TIME)}>{d.time}</p>
      {d.note ? <p className="mt-1 text-[15px] leading-[1.3]">{d.note}</p> : d.line ? <RunLine view={view} /> : null}
      <div className="mt-auto grid grid-cols-2 gap-2">
        {[d.main, d.second].map((b, i) => (
          <Button
            key={b.verb}
            variant={i === 0 ? 'default' : 'secondary'}
            className="min-w-0 px-2 text-[15px] whitespace-normal"
            onClick={runOf(b.verb, actions)}
          >
            {VERB_ICON[b.verb]}
            {b.title}
          </Button>
        ))}
      </div>
    </Tile>
  );
}

// Small widget: the sign, the minutes and the state.
export function WidgetSmall({ view, theme, label, className }: ITileProps) {
  const d = useTile(view);
  return (
    <Tile view={view} theme={theme} label={label} className={className}>
      <Sign state={signOf(view)} className="mb-auto size-10" />
      {d.short ? <p className={TIME}>{d.short}</p> : null}
      <p className="text-[17px] leading-[1.25] font-semibold">{d.status}</p>
      {d.state === 'awake' && d.side ? <p className="text-[15px] leading-[1.45]">{d.side}</p> : null}
    </Tile>
  );
}

// Quick start: one button as large as the widget, which starts, stops or resumes.
export function WidgetQuickStart({ view = READY, theme = 'dark', label, className, ...actions }: Partial<ITileProps>) {
  const d = useTile(view);
  const ready = d.state === 'ready';
  return (
    <Tile view={view} theme={theme} label={label} className={cn('p-2', className)}>
      {ready ? null : (
        <div className="mb-2 flex-none px-1">
          <Status view={view} text={d.status} />
          <p className="text-[15px] leading-[1.45]">{d.state === 'awake' ? d.side : d.time}</p>
        </div>
      )}
      <Button
        variant={d.quick.verb === 'stop' ? 'secondary' : 'default'}
        className="min-h-0 w-full flex-1 flex-col gap-3 p-2 leading-[1.25] whitespace-normal"
        onClick={runOf(d.quick.verb, actions)}
      >
        {ready ? <Play className="size-8 fill-current" /> : VERB_ICON[d.quick.verb]}
        {d.quick.title}
      </Button>
    </Tile>
  );
}

// The widgets side by side, as a widget board shows them.
export function WidgetScreen({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div data-slot="widget-screen" className={cn('flex max-w-[374px] flex-wrap gap-4 bg-well p-4', className)}>
      {children}
    </div>
  );
}
