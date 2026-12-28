'use client';

import { LoaderCircle, Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { LOCALE_META, type TLocale } from '@/i18n/locales';
import { startHref } from '@/lib/routes';
import { cn } from '@/lib/utils';
import { EndsAt } from '../ends-at';
import { START } from './frame';

const MINUTES: Record<string, number | null> = {
  p15: 15,
  p30: 30,
  p45: 45,
  p60: 60,
  p120: 120,
  p240: 240,
  custom: 480,
  pinf: null,
  until: null,
};

// The link that starts a session. Its words change to "Starting…" at once and the button keeps its width.
export function StartLink({ href, label, className }: { href: string; label: string; className?: string }) {
  const t = useTranslations('tool.glance.set');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    // The back button can bring this page out of the cache as it was left.
    const ready = (): void => setBusy(false);
    window.addEventListener('pageshow', ready);
    return () => window.removeEventListener('pageshow', ready);
  }, []);
  const go = (e: MouseEvent<HTMLAnchorElement>): void => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (busy) e.preventDefault();
    else setBusy(true);
  };
  const face = 'col-start-1 row-start-1 inline-flex items-center justify-center gap-2.5 duration-quick';
  return (
    <Button asChild size="lg" className={cn(START, className)}>
      <a href={href} onClick={go} aria-busy={busy || undefined}>
        <span className="grid">
          <span aria-hidden={busy} className={cn(face, 'transition-opacity', busy && 'opacity-0')}>
            <Play className="size-4.5" fill="currentColor" aria-hidden="true" />
            <span>{label}</span>
          </span>
          <span aria-hidden={!busy} className={cn(face, 'transition-opacity', !busy && 'opacity-0')}>
            <LoaderCircle className={cn('size-5', busy && 'animate-spinner')} strokeWidth={1.75} aria-hidden="true" />
            <span>{t('starting')}</span>
          </span>
        </span>
      </a>
    </Button>
  );
}

const CHOICES = ['p30', 'p60', 'pinf', 'p120'] as const;
const inOrder = (a: string, b: string): number => (MINUTES[a] ?? Infinity) - (MINUTES[b] ?? Infinity);

// The start of an article: the length in the button, the end time under it and, for hands that are busy, other
// lengths that change both without starting.
export function StartCard({
  preset,
  mode,
  locale,
  lengths = false,
  row = false,
  children,
}: {
  preset: string;
  mode: string;
  locale: TLocale;
  lengths?: boolean;
  row?: boolean;
  children?: ReactNode;
}) {
  const t = useTranslations('tool');
  const td = useTranslations('content.daylight');
  const [picked, setPicked] = useState(preset);
  const minutes = MINUTES[picked] ?? null;
  const short = (id: string): string =>
    id === 'pinf' || id === 'until'
      ? t('glance.set.noEnd')
      : id === 'custom'
        ? t('preset.eightHour')
        : t(`preset.${id}._`);
  const full = (id: string): string =>
    id === 'pinf'
      ? t('glance.len.4')
      : id === 'p60'
        ? t('glance.len.2')
        : id === 'p120'
          ? t('glance.len.3')
          : t(`preset.${id}._`);
  const others = CHOICES.filter((id) => id !== preset).slice(0, 3);
  const href = `${startHref(picked, mode, locale)}${picked === 'custom' ? '&minutes=480' : ''}${mode === 'cook' ? '&face=bold' : ''}`;
  const [before = '', after = ''] = t('glance.face.ends', { time: '{time}' }).split('{time}');
  return (
    <div
      id="s-tool"
      className={cn(
        'grid scroll-mt-6 gap-3 min-[600px]:justify-items-start',
        row && 'min-[700px]:grid-cols-[auto_minmax(0,1fr)] min-[700px]:items-center min-[700px]:gap-6',
      )}
    >
      <StartLink
        href={href}
        label={t('glance.set.cta', { len: short(picked) })}
        {...(lengths ? { className: 'min-h-20' } : {})}
      />
      <p className="m-0 type-body">
        <b className="font-semibold">
          {minutes ? (
            <>
              {before}
              <EndsAt
                minutes={minutes}
                locale={LOCALE_META[locale].htmlLang}
                tomorrow={t('when.tomorrow', { time: '{time}' })}
                fallback="…"
              />
              {after}
            </>
          ) : (
            td('runs')
          )}
        </b>
        {children && <> {children}</>}
      </p>
      {lengths && (
        <ToggleGroup
          type="single"
          variant="chip"
          value={picked}
          onValueChange={(v) => {
            if (v) setPicked(v);
          }}
          aria-label={td('lengths')}
          className="grid w-full max-w-[520px] grid-cols-2 gap-2 min-[600px]:grid-cols-4"
        >
          {[preset, ...others].sort(inOrder).map((id) => (
            <ToggleGroupItem key={id} value={id} className="h-auto min-h-16 w-full px-2 type-body whitespace-normal">
              {full(id)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}
      {lengths && (
        <span role="status" className="sr-only">
          {picked === preset ? '' : t('glance.set.cta', { len: full(picked) })}
        </span>
      )}
    </div>
  );
}
