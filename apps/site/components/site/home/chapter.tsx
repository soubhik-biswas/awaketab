import type { ReactNode } from 'react';
import type { TLocale } from '@/i18n/locales';
import { clockText, localeDial } from '@/lib/clock-format';
import { cn } from '@/lib/utils';

// One moment of the day: its time, a headline with a line of text, and what belongs to it.
export function Chapter({
  id,
  hour,
  minute,
  locale,
  h,
  intro,
  children,
  aside,
  className,
}: {
  id: string;
  hour: number;
  minute: number;
  locale: TLocale;
  h: string;
  intro: ReactNode;
  children?: ReactNode;
  // Stands beside the headline on wide screens instead of below it.
  aside?: ReactNode;
  className?: string;
}) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    <section
      aria-labelledby={`day-${id}`}
      className={cn(
        'site-wrap relative grid grid-cols-1 gap-4 py-12 min-[900px]:gap-8 min-[900px]:py-18',
        aside
          ? 'min-[900px]:grid-cols-[144px_minmax(0,1fr)_minmax(0,1.3fr)]'
          : 'min-[900px]:grid-cols-[144px_minmax(0,1fr)]',
        className,
      )}
    >
      <p className="m-0 type-lead min-[900px]:pt-2">
        <time dateTime={`${pad(hour)}:${pad(minute)}`}>{clockText(hour, minute, locale, localeDial(locale))}</time>
      </p>
      <div className="grid max-w-[760px] content-start gap-4">
        <h2 id={`day-${id}`} className="m-0 type-title text-balance">
          {h}
        </h2>
        {intro}
      </div>
      {aside}
      {children && <div className="min-w-0 min-[900px]:col-span-full">{children}</div>}
    </section>
  );
}
