import { ArrowRight, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { WRAP } from './article/frame';
import './article.css';

// A page that draws its own opening and sections; the shell gives it the whole width.
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn('at-page flex flex-col bg-sheet pb-8 text-ink [--hole:var(--sheet)] min-[600px]:pb-12', className)}
    >
      {children}
    </div>
  );
}

export function Section({
  id,
  h,
  label,
  sub,
  className,
  children,
}: {
  id?: string;
  h?: string;
  label?: string;
  sub?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const headId = id && h ? `${id}-h` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={headId}
      aria-label={headId ? undefined : (label ?? h)}
      className={cn(
        'scroll-mt-6 py-8 min-[600px]:py-10 [.at-opening+&]:pt-12 min-[600px]:[.at-opening+&]:pt-16',
        WRAP,
        className,
      )}
    >
      {h && (
        <h2 id={headId} className="m-0 mb-4 type-heading text-balance">
          {h}
        </h2>
      )}
      {sub && <p className="m-0 -mt-2 mb-6 max-w-[68ch] type-body text-ink-2">{sub}</p>}
      {children}
    </section>
  );
}

export interface ILinkRow {
  href: string;
  title: string;
  line?: string;
  // The language of the page behind the link, when it is not this page's.
  lang?: string;
}

export function LinkRows({ items, className }: { items: readonly ILinkRow[]; className?: string }) {
  return (
    <ul role="list" className={cn('m-0 list-none p-0', className)}>
      {items.map((item) => (
        <li key={item.href} className="border-t border-line">
          <a
            href={item.href}
            hrefLang={item.lang}
            className="group flex min-h-15 items-center justify-between gap-4 py-3 leading-[1.4] text-ink no-underline"
          >
            <span className="grid min-w-0 gap-1">
              <b className="font-semibold underline-offset-4 group-hover:underline group-hover:decoration-[1.5px]">
                {item.title}
              </b>
              {item.line && <span className="type-small text-ink-2">{item.line}</span>}
            </span>
            <ArrowRight className="size-5 flex-none rtl:-scale-x-100" strokeWidth={1.75} aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
  );
}

export interface IDef {
  key: string;
  term: ReactNode;
  id?: string;
  text: ReactNode;
}

// Names and what they mean, one to a row.
export function Defs({
  items,
  className,
  row = 'min-[600px]:grid-cols-[160px_minmax(0,1fr)]',
}: {
  items: readonly IDef[];
  className?: string;
  row?: string;
}) {
  return (
    <dl className={cn('m-0', className)}>
      {items.map((item) => (
        <div key={item.key} className={cn('grid gap-x-4 gap-y-1 border-t border-line py-3 leading-[1.45]', row)}>
          <dt id={item.id} className="scroll-mt-6 font-semibold wrap-anywhere">
            {item.term}
          </dt>
          <dd className="m-0 min-w-0">{item.text}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Crosses({ items }: { items: ReadonlyArray<{ key: string; text: ReactNode }> }) {
  return (
    <ul role="list" className="m-0 list-none p-0">
      {items.map((item) => (
        <li key={item.key} className="flex gap-3 border-t border-line py-3 leading-[1.45]">
          <X className="mt-0.5 size-5 flex-none text-ink-2" strokeWidth={1.75} aria-hidden="true" />
          <span className="min-w-0">{item.text}</span>
        </li>
      ))}
    </ul>
  );
}
