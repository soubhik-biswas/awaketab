'use client';

import type { CSSProperties, ReactNode } from 'react';
import { Pause, Play, Square } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { StateLine } from '@/components/embed/state-line';
import { Button } from '@/components/ui/button';
import type { TEmbedMode, TEmbedSize } from '@/lib/embed/protocol';
import { cn } from '@/lib/utils';
import type { TWakeState } from '@/lib/wake';

export type TEmbedReason = 'unknown' | 'insecure' | 'policy';

export interface IEmbedWidgetProps {
  mode: TEmbedMode;
  size: TEmbedSize;
  theme: 'light' | 'dark' | 'oled';
  state: TWakeState;
  // The end of a timed session and the time left of a paused one; null when it has no end.
  until?: string | null;
  left?: string | null;
  reason?: TEmbedReason;
  digits: string;
  // One line under the digits: what the widget does now, or why it cannot.
  line: string;
  // Where "How to fix it" goes; null leaves the link out.
  fix?: string | null;
  accent?: { bg: string; fg: string } | null;
  timers?: ReactNode;
  onMain: () => void;
  onPause: () => void;
  className?: string;
}

const DIGITS = 'm-0 font-medium leading-none tracking-[-0.035em] tabular-nums';
const FLAT = 'shadow-none active:shadow-none';

// The website widget: status words, big digits and one main button, on a plain sheet with a thin edge. It is a guest
// on somebody else's page, so it has no light, no shadow, no logo and nothing that moves.
export function EmbedWidget(p: IEmbedWidgetProps) {
  const t = useTranslations('embed');
  const td = useTranslations('embed.daylight');
  const ts = useTranslations('surfaces.embed');
  const tg = useTranslations('tool.glance');
  const full = p.size === 'full';
  const cook = p.mode === 'cook';
  const failed = p.state === 'blocked' || p.state === 'unsupported';
  const paused = p.state === 'paused';
  const canPause = cook && (paused || p.state === 'running' || p.state === 'fallback');

  // The tool's own words, so one state reads the same in the widget and on awaketab.com.
  const words: Record<TWakeState, string> = {
    idle: tg('pill.idle'),
    starting: tg('pill.starting'),
    running: p.until ? tg('pill.awake', { time: p.until }) : tg('pill.awakeOpen'),
    fallback: p.until ? tg('pill.fallback', { time: p.until }) : tg('pill.fallbackOpen'),
    paused: p.left ? tg('pill.paused', { dur: p.left }) : tg('pill.pausedOpen'),
    needsyou: tg('pill.needsyou'),
    blocked: tg('pill.blocked', { reason: tg(`reason.${p.reason ?? 'unknown'}`) }),
    unsupported: tg('pill.unsupported'),
    ended: tg('pill.idle'),
  };

  const start = p.state === 'idle' || p.state === 'ended';
  const main = start || p.state === 'needsyou';
  const accent: CSSProperties | undefined =
    p.accent && main ? { background: p.accent.bg, borderColor: p.accent.bg, color: p.accent.fg } : undefined;
  const mainButton = (
    <Button
      type="button"
      variant={main ? 'default' : 'secondary'}
      aria-label={start ? td('startLabel') : undefined}
      onClick={p.onMain}
      style={accent}
      className={cn(
        FLAT,
        full
          ? cn('min-w-0 flex-1 px-3 @min-[600px]:min-w-32 @min-[600px]:flex-none', cook ? 'min-h-16' : 'min-h-14')
          : cn('max-w-28 text-balance whitespace-normal', cook ? 'min-h-16 min-w-24' : 'min-h-12'),
      )}
    >
      {main && full ? <Play className="fill-current" aria-hidden="true" /> : null}
      {main || failed ? null : <Square className="fill-current" aria-hidden="true" />}
      {start ? t('start') : main ? td('resume') : failed ? td('tryAgain') : ts('stop')}
    </Button>
  );
  const fix =
    failed && p.fix ? (
      <a
        href={p.fix}
        target="_blank"
        rel="noopener"
        aria-label={td('fixLabel')}
        className="inline-flex min-h-11 items-center type-small text-ink underline decoration-[1.5px] underline-offset-4 hover:decoration-[3px]"
      >
        {td('fix')}
      </a>
    ) : null;

  if (!full) {
    return (
      <div className={cn('@container flex w-full', p.theme, p.className)}>
        <section
          aria-label={t('frame.title')}
          data-slot="embed-widget"
          data-state={p.state}
          className="flex min-h-[104px] w-full items-center gap-3 rounded-control border border-edge bg-sheet px-4 py-1 text-ink [--hole:var(--sheet)] @max-[239px]:flex-wrap @max-[239px]:py-3"
        >
          <div className="min-w-0 flex-1">
            <StateLine
              state={p.state}
              text={words[p.state]}
              className={cn('leading-[1.25]', p.mode === 'minimal' && !failed ? 'text-[17px]' : 'text-[15px]')}
            />
            {failed ? (
              fix
            ) : p.mode === 'minimal' ? null : canPause ? (
              <button
                type="button"
                onClick={p.onPause}
                aria-label={t(paused ? 'digits.resume' : 'digits.pause', { time: p.digits })}
                className={cn(
                  DIGITS,
                  'relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-key border-0 bg-transparent p-0 text-[36px] text-ink after:absolute after:-inset-x-1 after:-inset-y-2.5',
                )}
              >
                {p.digits}
                {paused ? (
                  <Play className="size-5 fill-current" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Pause className="size-5 fill-current" strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            ) : (
              <p className={cn(DIGITS, 'mt-1 text-[36px]')}>{p.digits}</p>
            )}
            <span className="sr-only">{p.line}</span>
          </div>
          {mainButton}
        </section>
      </div>
    );
  }

  return (
    <div className={cn('@container flex w-full', p.theme, p.className)}>
      <section
        aria-label={t('frame.title')}
        data-slot="embed-widget"
        data-state={p.state}
        className={cn(
          'flex min-h-[240px] w-full flex-col gap-4 rounded-control border border-edge bg-sheet p-5 text-ink [--hole:var(--sheet)] @min-[600px]:flex-row @min-[600px]:gap-6',
          cook ? '@min-[600px]:py-4' : '@min-[600px]:px-8 @min-[600px]:py-6',
        )}
      >
        <div
          className={cn(
            'flex min-w-0 flex-1 flex-col justify-between gap-4',
            !cook && '@min-[600px]:flex-row @min-[600px]:items-center',
          )}
        >
          <div className={cn('flex min-w-0 flex-col items-start gap-1', !cook && '@min-[600px]:gap-2')}>
            <StateLine
              state={p.state}
              text={words[p.state]}
              className={cn('leading-[1.25]', p.mode === 'minimal' ? 'text-[23px]' : 'text-[19px]')}
            />
            {failed || p.mode === 'minimal' ? null : (
              <p className={cn(DIGITS, 'text-[min(64px,18.5cqw)]', !cook && '@min-[600px]:text-[96px]')}>{p.digits}</p>
            )}
            <p className={cn('m-0 type-small', failed ? 'text-ink' : 'text-ink-2')}>{p.line}</p>
            {fix}
          </div>
          <div className="flex gap-2">
            {canPause ? (
              <Button
                type="button"
                variant="secondary"
                onClick={p.onPause}
                className="min-h-16 min-w-0 flex-1 px-3 @min-[600px]:min-w-32 @min-[600px]:flex-none"
              >
                {paused ? (
                  <Play className="fill-current" aria-hidden="true" />
                ) : (
                  <Pause className="fill-current" aria-hidden="true" />
                )}
                {td(paused ? 'resume' : 'pause')}
              </Button>
            ) : null}
            {mainButton}
          </div>
        </div>
        {p.timers}
      </section>
    </div>
  );
}
