import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { articleIn, articles, HUBS, type TArticle } from '@/lib/content';
import { SITE, toolHref, type TContentKind } from '@/lib/routes';
import { articleSchema, pageMetadata, titleFor, withItemList } from '@/lib/seo';
import { cn } from '@/lib/utils';
import { DarkLaptop, StillFace } from './article/device';
import { START, WRAP } from './article/frame';
import { DataTable, tx, type TCell } from './blocks';
import { JsonLd } from './json-ld';
import { COMPARE, DEVICES, LEARN, LEARN_FIRST, SYMPTOMS, type ITableGroup } from './lists/data';
import { ThisBrowser } from './lists/this-browser';
import { UsesList } from './lists/uses';
import { Opening } from './page-hero';

export async function hubMetadata(kind: TContentKind): Promise<Metadata> {
  const tp = await getTranslations({ locale: 'en', namespace: 'page' });
  const ts = await getTranslations({ locale: 'en', namespace: 'site' });
  const h1 = kind === 'for' ? ts('hub.for.h1') : tp(`hub.${kind}.h1`);
  return pageMetadata({
    title: titleFor(h1),
    description: tp(`hub.${kind}.description`),
    path: `/${kind}`,
    og: {
      template: kind === 'for' ? 'use' : 'guide',
      kicker: ts(`hub.${kind}.eyebrow`),
      title: h1,
    },
  });
}

const h1Class = 'm-0 max-w-[26ch] type-title';
const leadClass = 'm-0 mt-4 max-w-[56ch] at-lead';

// Articles that the written list does not know yet, so a new page is never missing from its hub.
const rest = (pages: readonly TArticle[], known: readonly string[]): TArticle[] =>
  pages.filter((a) => !known.includes(a.enSlug));

function Title({ h1, children }: { h1: string; children: ReactNode }) {
  return (
    <div>
      <h1 className={h1Class}>{h1}</h1>
      <p className={leadClass}>{children}</p>
    </div>
  );
}

function Uses({ h1, pages }: { h1: string; pages: readonly TArticle[] }) {
  return (
    <>
      <Opening flat="wall">
        <div className="py-8 min-[900px]:py-11">
          <Title h1={h1}>How long do you need? Each page has a session ready to start.</Title>
        </div>
      </Opening>
      <UsesList pages={pages} />
    </>
  );
}

const link = (kind: TContentKind, a: TArticle): TCell =>
  tx(
    <a href={`/${kind}/${a.enSlug}`} className="at-link">
      {a.h1}
    </a>,
    true,
  );

const tableRows = (kind: TContentKind, rows: ITableGroup['rows']): TCell[][] =>
  rows.flatMap((row) => {
    const a = articleIn(kind, row.slug, 'en');
    return a ? [[link(kind, a), ...row.cells]] : [];
  });

function Rest({ kind, pages, title }: { kind: TContentKind; pages: readonly TArticle[]; title: string }) {
  if (pages.length === 0) return null;
  return (
    <section aria-labelledby="more-h">
      <h2 id="more-h" className="m-0 mb-5 type-heading">
        {title}
      </h2>
      <PageLinks kind={kind} items={pages.map((a) => ({ a, line: a.description }))} />
    </section>
  );
}

function PageLinks({ kind, items }: { kind: TContentKind; items: ReadonlyArray<{ a: TArticle; line: string }> }) {
  return (
    <ul role="list" className="m-0 list-none p-0">
      {items.map(({ a, line }) => (
        <li key={a.enSlug} className="border-t border-line">
          <a
            href={`/${kind}/${a.enSlug}`}
            className="block py-5 text-ink no-underline underline-offset-[5px] hover:underline"
          >
            <span className="block type-subhead">{a.h1}</span>
            <span className="block type-body text-ink-2">{line}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

function Devices({ h1, pages }: { h1: string; pages: readonly TArticle[] }) {
  const known = DEVICES.flatMap((g) => g.rows.map((r) => r.slug));
  return (
    <>
      <Opening light={{ p: 0.55 }}>
        <div className="grid gap-8 py-8 min-[900px]:grid-cols-[minmax(0,1fr)_360px] min-[900px]:items-center min-[900px]:gap-18 min-[900px]:py-12">
          <Title h1={h1}>It works in every current browser, as long as the tab is in front.</Title>
          <div className="grid gap-4">
            <ThisBrowser />
            <Button asChild size="md" className="w-full">
              <a href={toolHref()}>Open the timer</a>
            </Button>
          </div>
        </div>
      </Opening>
      <div className={cn(WRAP, 'grid gap-16 py-12 min-[900px]:py-20')}>
        {DEVICES.map((group) => (
          <section key={group.title}>
            <h2 className="m-0 mb-4 type-heading">{group.title}</h2>
            <DataTable
              label={group.title}
              cols={['Device', 'Tab in front', 'Tab hidden', 'Good to know']}
              rows={tableRows('on', group.rows)}
              template="1.28fr 1fr 0.68fr 1.04fr"
            />
          </section>
        ))}
        <Rest kind="on" pages={rest(pages, known)} title="More devices" />
        <p className="m-0 max-w-[68ch] type-small text-ink-2">
          Checked against browser documentation and engine source on 26 September 2026. Our own device results are still
          pending.{' '}
          <a href="/learn/browser-support-matrix" className="at-link text-ink">
            See the full support table
          </a>
        </p>
      </div>
    </>
  );
}

function Compare({ h1, pages }: { h1: string; pages: readonly TArticle[] }) {
  const facts: ReadonlyArray<[string, ReactNode]> = [
    ['What it is', 'Web page'],
    ['Tab hidden', 'Stops'],
    ['Setup', 'None'],
    ['Pick it when', 'You cannot install anything, or want an end time and a status you can trust.'],
  ];
  return (
    <>
      <Opening flat="sheet">
        <div className="py-8 min-[900px]:py-11">
          <Title h1={h1}>
            AwakeTab needs no install, and works while its tab is visible. If that does not fit, one of these might.
          </Title>
        </div>
      </Opening>
      <div className={cn(WRAP, 'grid gap-10 pb-16 min-[900px]:pb-20')}>
        <section
          aria-labelledby="us-h"
          className="rounded-panel bg-wall-hi px-6 py-5 dark:shadow-[inset_0_0_0_1.5px_var(--line)]"
        >
          <h2 id="us-h" className="m-0 type-subhead">
            AwakeTab, for reference
          </h2>
          <dl className="m-0 mt-3 flex flex-col gap-3 min-[900px]:flex-row min-[900px]:gap-12">
            {facts.map(([name, value]) => (
              <div key={name}>
                <dt className="type-small text-ink-2">{name}</dt>
                <dd className="m-0 type-body">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <DataTable
          label="Other tools that keep a screen awake"
          cols={['Comparison', 'The other tool is', 'With no tab in view', 'Setup', 'Pick the other tool when']}
          rows={tableRows('vs', COMPARE)}
          template="1.28fr 1.24fr 0.6fr 0.6fr 1.6fr"
        />
        <Rest
          kind="vs"
          pages={rest(
            pages,
            COMPARE.map((r) => r.slug),
          )}
          title="More comparisons"
        />
        <p className="m-0 max-w-[68ch] type-small text-ink-2">
          Facts checked on 26 September 2026. With AwakeTab for Chrome, the browser extension, a hidden tab counts too.{' '}
          <a href="/extension" className="at-link text-ink">
            What the extension adds
          </a>
        </p>
      </div>
    </>
  );
}

function Fixes({ h1, pages }: { h1: string; pages: readonly TArticle[] }) {
  const rows = [
    ...SYMPTOMS.flatMap(({ slug, symptom, cause }) => {
      const a = articleIn('guides', slug, 'en');
      return a ? [{ a, symptom, cause }] : [];
    }),
    ...rest(
      pages,
      SYMPTOMS.map((s) => s.slug),
    ).map((a) => ({ a, symptom: a.crumb ?? a.h1, cause: a.description })),
  ];
  return (
    <>
      <Opening flat="wall">
        <div className="grid gap-8 py-8 min-[900px]:grid-cols-[minmax(0,1fr)_300px] min-[900px]:items-center min-[900px]:gap-18 min-[900px]:py-12">
          <Title h1={h1}>What does your screen do? Pick the line that sounds like it.</Title>
          <div className="hidden min-[900px]:block">
            <DarkLaptop />
          </div>
        </div>
      </Opening>
      <div className={cn(WRAP, 'py-6 pb-16 min-[900px]:py-8 min-[900px]:pb-20')}>
        <ul role="list" className="m-0 list-none p-0">
          {rows.map(({ a, symptom, cause }) => (
            <li key={a.enSlug} className="border-b border-line last:border-b-0">
              <a
                href={`/guides/${a.enSlug}`}
                className="group grid gap-2 py-7 text-ink no-underline min-[900px]:grid-cols-[minmax(0,1.18fr)_minmax(0,1fr)] min-[900px]:gap-10 min-[900px]:py-9"
              >
                <span className="max-w-[24ch] type-heading text-balance">{symptom}</span>
                <span>
                  <span className="block type-body font-semibold underline decoration-[1.5px] underline-offset-4 group-hover:decoration-[3px]">
                    {a.h1}
                  </span>
                  <span className="mt-1 block type-body text-ink-2">{cause}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        <p className="m-0 mt-10 type-body">
          Only need it for one task? You can leave the settings alone.{' '}
          <a href={toolHref()} className="at-link">
            Keep this tab in front instead
          </a>
          .
        </p>
      </div>
    </>
  );
}

function Learn({ pages }: { pages: readonly TArticle[] }) {
  const first = articleIn('learn', LEARN_FIRST, 'en');
  const extra = rest(pages, [LEARN_FIRST, ...LEARN.flatMap((g) => g.items.map((i) => i.slug))]);
  return (
    <>
      <Opening light={{ p: 0.3 }}>
        <div className="grid gap-8 py-8 min-[900px]:grid-cols-[440px_minmax(0,1fr)] min-[900px]:items-center min-[900px]:gap-18 min-[900px]:py-6 min-[900px]:pb-12">
          <div aria-hidden="true" className="order-last flex justify-center min-[900px]:order-none">
            <StillFace face="ring" size={440} tabletSize={380} phoneSize={260} />
          </div>
          <div className="grid justify-items-start gap-6">
            <Title h1="How AwakeTab works, and where it stops">
              It asks your browser to keep the display on, then shows you what the browser answered. That is the whole
              trick.
            </Title>
            {first && (
              <Button asChild variant="secondary" size="md" className={START}>
                <a href={`/learn/${LEARN_FIRST}`}>
                  {first.h1}
                  <ArrowRight className="size-5 rtl:rotate-180" strokeWidth={1.75} aria-hidden="true" />
                </a>
              </Button>
            )}
          </div>
        </div>
      </Opening>
      <div className={cn(WRAP, 'py-12 min-[900px]:py-20')}>
        <div className="grid items-start gap-16 min-[900px]:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] min-[900px]:gap-24">
          {LEARN.map((group, i) => {
            const id = `learn-${String(i + 1)}`;
            return (
              <section key={group.title} aria-labelledby={id}>
                <h2 id={id} className="m-0 mb-4 type-heading">
                  {group.title}
                </h2>
                <PageLinks
                  kind="learn"
                  items={[
                    ...group.items.flatMap(({ slug, line }) => {
                      const a = articleIn('learn', slug, 'en');
                      return a ? [{ a, line }] : [];
                    }),
                    ...(i === 0 ? extra.map((a) => ({ a, line: a.description })) : []),
                  ]}
                />
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}

// Five lists, five questions: how long, which device, which tool, what the screen does, and what to read first.
// English only. The list in the structured data keeps the order and the names of HUBS.
export async function HubPage({ kind }: { kind: TContentKind }) {
  const tp = await getTranslations({ locale: 'en', namespace: 'page' });
  const ts = await getTranslations({ locale: 'en', namespace: 'site' });
  const hub = HUBS[kind];
  const canonical = `${SITE}/${kind}`;
  const pages = articles(kind).filter((a) => a.locale === 'en');
  const listed = hub.groups.flatMap((g) => g.items.map((i) => i.slug));
  const all = [...listed, ...pages.map((a) => a.enSlug).filter((slug) => !listed.includes(slug))].flatMap((slug) => {
    const a = articleIn(kind, slug, 'en');
    return a ? [{ name: kind === 'for' ? a.h1 : (a.crumb ?? a.h1), url: `${SITE}/${kind}/${slug}` }] : [];
  });
  const h1 = kind === 'for' ? ts('hub.for.h1') : tp(`hub.${kind}.h1`);
  const schema = withItemList(
    articleSchema({
      canonical,
      title: tp(`hub.${kind}.h1`),
      description: tp(`hub.${kind}.description`),
      locale: 'en',
      published: '2026-09-09',
      breadcrumbs: [
        { name: 'AwakeTab', url: SITE },
        { name: hub.crumb, url: canonical },
      ],
    }),
    tp(`hub.${kind}.h1`),
    all,
  );
  return (
    <div className="at-page bg-sheet">
      <JsonLd schema={schema} />
      {kind === 'for' && <Uses h1={h1} pages={pages} />}
      {kind === 'on' && <Devices h1={h1} pages={pages} />}
      {kind === 'vs' && <Compare h1={h1} pages={pages} />}
      {kind === 'guides' && <Fixes h1={h1} pages={pages} />}
      {kind === 'learn' && <Learn pages={pages} />}
    </div>
  );
}
