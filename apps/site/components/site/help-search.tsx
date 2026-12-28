'use client';

import { MessageSquare, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { WRAP } from './article/frame';
import { Opening } from './page-hero';
import { Defs, Page, Section } from './page-parts';

export interface IHelpEntry {
  title: string;
  line: string;
  group: string;
  href: string;
  words: string;
}

export interface IHelpLabels {
  h1: string;
  page: string;
  search: string;
  placeholder: string;
  clear: string;
  often: string;
  results: string;
  one: string;
  many: string;
  zero: string;
  none: string;
  noneHint: string;
  ways: ReadonlyArray<{ term: string; label: string; href: string }>;
  stuck: string;
  stuckBody: string;
  stuckMore: string;
  feedback: string;
  tell: {
    h1: string;
    lead: string;
    write: string;
    steps: readonly string[];
    sent: string;
    fields: ReadonlyArray<readonly [term: string, text: string]>;
    note: string;
    back: string;
  };
}

const TELL = '#still-stuck';
const CHIP =
  'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-control border-[1.5px] border-edge bg-transparent px-4 type-small leading-none font-medium text-ink no-underline transition-colors duration-quick ease-out hover:bg-ink/9 active:bg-ink/16';

const onHash = (cb: () => void) => {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
};

const termsOf = (query: string): string[] => query.toLowerCase().split(/\s+/u).filter(Boolean);

// The words that were typed, filled with ink where they appear.
function Marked({ text, terms }: { text: string; terms: readonly string[] }) {
  if (terms.length === 0) return text;
  const pattern = terms.map((x) => x.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')).join('|');
  return text.split(new RegExp(`(${pattern})`, 'giu')).map((part, i) =>
    i % 2 === 1 ? (
      <mark key={i} className="rounded-[4px] bg-ink px-0.5 text-on-ink">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

function Stuck({ labels, feedback }: { labels: IHelpLabels; feedback: string }) {
  return (
    <section
      aria-labelledby="help-stuck"
      className={cn(
        'pb-8 min-[1000px]:grid min-[1000px]:grid-cols-[auto_minmax(0,1fr)_auto] min-[1000px]:items-center min-[1000px]:gap-10',
        WRAP,
      )}
    >
      <h2 id="help-stuck" className="m-0 mb-2 type-heading min-[1000px]:mb-0">
        {labels.stuck}
      </h2>
      <p className="m-0 max-w-[68ch]">
        {labels.stuckBody}{' '}
        <a href={TELL} className="at-link">
          {labels.stuckMore}
        </a>
      </p>
      <Button asChild variant="secondary" size="md" className="mt-5 min-[1000px]:mt-0">
        <a href={feedback}>
          <MessageSquare aria-hidden="true" />
          {labels.feedback}
        </a>
      </Button>
    </section>
  );
}

function Tell({ labels, feedback }: { labels: IHelpLabels['tell'] & { send: string }; feedback: string }) {
  const head = useRef<HTMLHeadingElement | null>(null);
  useEffect(() => head.current?.focus(), []);
  return (
    <>
      <Opening light={{ p: 0.7, slat: 0.5, glow: 0.7 }}>
        <div className="max-w-[720px] pt-8 pb-14">
          <h1 ref={head} tabIndex={-1} className="m-0 type-title outline-none">
            {labels.h1}
          </h1>
          <p className="m-0 mt-4.5 at-lead">{labels.lead}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild size="lg" className="w-full min-[600px]:w-auto">
              <a href={feedback}>
                <MessageSquare aria-hidden="true" />
                {labels.send}
              </a>
            </Button>
            <Button asChild variant="ghost" size="lg" className="w-full min-[600px]:w-auto">
              <a href="#">{labels.back}</a>
            </Button>
          </div>
        </div>
      </Opening>
      <Section>
        <div className="grid gap-12 min-[600px]:grid-cols-2">
          <div>
            <h2 className="m-0 mb-4 type-heading">{labels.write}</h2>
            <ol className="m-0 list-none p-0">
              {labels.steps.map((step, i) => (
                <li key={i} className="flex max-w-[60ch] gap-4 pb-6">
                  <span aria-hidden="true" className="w-8 flex-none type-heading leading-none font-medium text-ink-2">
                    {i + 1}
                  </span>
                  <span className="min-w-0">{step}</span>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h2 className="m-0 mb-4 type-heading">{labels.sent}</h2>
            <Defs
              row="grid-cols-[116px_minmax(0,1fr)]"
              items={labels.fields.map(([term, text]) => ({ key: term, term, text }))}
            />
            <p className="m-0 mt-4 max-w-[68ch] type-small text-ink-2">{labels.note}</p>
          </div>
        </div>
      </Section>
    </>
  );
}

// The help centre. Typing swaps the page for its answers; "#still-stuck" shows what to write to us.
export function HelpSearch({
  topics,
  chips,
  tries,
  labels,
  feedback,
  children,
}: {
  topics: readonly IHelpEntry[];
  chips: ReadonlyArray<readonly [label: string, href: string]>;
  tries: readonly string[];
  labels: IHelpLabels;
  feedback: string;
  children: ReactNode;
}) {
  const [q, setQ] = useState('');
  const field = useRef<HTMLInputElement | null>(null);
  const hash = useSyncExternalStore(
    onHash,
    () => window.location.hash,
    () => '',
  );
  const query = q.trim();
  const terms = useMemo(() => termsOf(query), [query]);
  const hits = useMemo(
    () =>
      terms.length === 0
        ? []
        : topics.filter((topic) => {
            const text = `${topic.title} ${topic.line} ${topic.words}`.toLowerCase();
            return terms.every((x) => text.includes(x));
          }),
    [terms, topics],
  );
  const look = (next: string) => {
    setQ(next);
    field.current?.focus();
  };

  if (hash === TELL)
    return (
      <Page>
        <Tell labels={{ ...labels.tell, send: labels.feedback }} feedback={feedback} />
      </Page>
    );

  const typed = terms.length > 0;
  const count = (hits.length === 0 ? labels.zero : hits.length === 1 ? labels.one : labels.many)
    .replace('{n}', String(hits.length))
    .replace('{q}', query);

  return (
    <Page>
      <Opening {...(typed ? {} : { light: { p: 0.55, glow: 0.8 } })}>
        <div
          className={cn(
            'grid max-w-[760px]',
            typed ? 'gap-3 pt-2 pb-6' : 'gap-5 pt-8 pb-12 min-[1000px]:pt-12 min-[1000px]:pb-18',
          )}
        >
          <h1 className={typed ? 'sr-only' : 'm-0 type-title'}>{typed ? labels.page : labels.h1}</h1>
          <form role="search" onSubmit={(e) => e.preventDefault()} className="relative">
            <Search
              className="pointer-events-none absolute start-5 top-1/2 size-6 -translate-y-1/2"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <Input
              ref={field}
              type="search"
              value={q}
              aria-label={labels.search}
              placeholder={labels.placeholder}
              autoComplete="off"
              enterKeyHint="search"
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setQ('');
              }}
              className="h-18 ps-14 pe-16 type-lead [&::-webkit-search-cancel-button]:hidden"
            />
            {q !== '' && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={labels.clear}
                className="absolute end-3 top-1/2 -mt-5.5"
                onClick={() => look('')}
              >
                <X aria-hidden="true" />
              </Button>
            )}
          </form>
          <p role="status" className={typed ? 'm-0' : 'sr-only'}>
            {typed ? count : ''}
          </p>
          {!typed && (
            <nav aria-label={labels.often} className="flex flex-wrap items-center gap-3">
              <span aria-hidden="true" className="type-small">
                {labels.often}
              </span>
              {chips.map(([label, href]) => (
                <a key={href} href={href} className={CHIP}>
                  {label}
                </a>
              ))}
            </nav>
          )}
        </div>
      </Opening>

      {!typed && children}

      {typed && hits.length > 0 && (
        <section aria-label={labels.results} className={cn('pt-4 pb-12', WRAP)}>
          <ol className="m-0 max-w-[860px] list-none p-0">
            {hits.map((hit) => (
              <li key={hit.href} className="border-b border-line">
                <a href={hit.href} className="grid gap-2 py-6 text-ink no-underline">
                  <h2 className="m-0 type-lead leading-[1.3] font-semibold underline decoration-[1.5px] underline-offset-4">
                    <Marked text={hit.title} terms={terms} />
                  </h2>
                  <span>
                    <Marked text={hit.line} terms={terms} />
                  </span>
                  <span className="type-small text-ink-2">{hit.group}</span>
                </a>
              </li>
            ))}
          </ol>
        </section>
      )}

      {typed && hits.length === 0 ? (
        <section className={cn('pt-10 pb-12', WRAP)}>
          <h2 className="m-0 type-title wrap-anywhere">{labels.none.replace('{q}', query)}</h2>
          <p className="m-0 mt-3 mb-4 type-lead">{labels.noneHint}</p>
          <div className="flex flex-wrap gap-3">
            {tries.map((word) => (
              <button key={word} type="button" className={CHIP} onClick={() => look(word)}>
                <Search className="size-4.5" strokeWidth={1.75} aria-hidden="true" />
                {word}
              </button>
            ))}
          </div>
          <Defs
            className="mt-10 max-w-[760px]"
            row="min-[600px]:grid-cols-[260px_minmax(0,1fr)] min-[600px]:items-center"
            items={labels.ways.map((way) => ({
              key: way.term,
              term: way.term,
              text: (
                <a href={way.href} className="at-link inline-flex min-h-11 items-center">
                  {way.label}
                </a>
              ),
            }))}
          />
        </section>
      ) : (
        <Stuck labels={labels} feedback={feedback} />
      )}
    </Page>
  );
}
