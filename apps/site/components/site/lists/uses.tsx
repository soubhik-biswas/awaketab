import { Play } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Button } from '@/components/ui/button';
import type { TArticle } from '@/lib/content';
import { startHref } from '@/lib/routes';
import { cn } from '@/lib/utils';
import { WRAP } from '../article/frame';
import { LENGTHS, USES } from './data';

// Use cases by how long they take: the light on each row reaches as far as the session is long.
export function UsesList({ pages }: { pages: readonly TArticle[] }) {
  const order = Object.keys(USES);
  const at = (a: TArticle): number => (order.includes(a.enSlug) ? order.indexOf(a.enSlug) : order.length);
  const known = new Set(LENGTHS.map((l) => l.preset));
  const inGroup = (preset: string): TArticle[] =>
    pages
      .filter((a) => a.preset === preset || (preset === 'pinf' && !known.has(a.preset)))
      .sort((a, b) => at(a) - at(b));
  return (
    <div className="bg-linear-to-b from-wall-hi to-wall pb-16">
      {LENGTHS.map((length, i) => {
        const items = inGroup(length.preset);
        const id = `len-${length.preset}`;
        if (items.length === 0) return null;
        return (
          <section key={length.preset} aria-labelledby={id} className="relative">
            <i
              aria-hidden="true"
              className={cn(
                'absolute inset-y-0 start-0 w-(--reach) bg-sun [.oled_&]:bg-transparent',
                length.reach === 100 ? 'at-span-open' : 'at-span',
              )}
              style={{ '--reach': `${String(length.reach)}%` } as CSSProperties}
            />
            <div className={cn('relative', WRAP)}>
              <div
                className={cn(
                  'grid gap-6 py-8 min-[900px]:grid-cols-[minmax(0,300px)_minmax(0,1fr)] min-[900px]:gap-12 min-[900px]:py-9',
                  i > 0 && 'border-t border-edge',
                )}
              >
                <div className="grid justify-items-start gap-4">
                  <h2 id={id} className="m-0 text-[clamp(44px,5vw,64px)] leading-none font-medium tracking-[-0.035em]">
                    {length.name}
                  </h2>
                  <Button asChild variant="secondary">
                    <a href={startHref(length.preset, 'standard')}>
                      <Play className="size-4" fill="currentColor" aria-hidden="true" />
                      {length.start}
                    </a>
                  </Button>
                </div>
                <ul
                  role="list"
                  className="m-0 grid list-none content-start gap-x-10 gap-y-3 p-0 min-[700px]:grid-cols-2"
                >
                  {items.map((a) => (
                    <li key={a.enSlug}>
                      <a
                        href={`/for/${a.enSlug}`}
                        className="flex min-h-11 flex-col justify-center text-ink no-underline underline-offset-[5px] hover:underline"
                      >
                        <span className="type-subhead">{a.h1}</span>
                        <span className="type-small text-ink-2">{USES[a.enSlug] ?? a.description}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
