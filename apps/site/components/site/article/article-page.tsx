import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Fragment, type ReactNode } from 'react';
import { WindowLight } from '@/components/daylight/window-light';
import { LOCALE_META, localePath, type TLocale } from '@/i18n/locales';
import {
  alternatesFor,
  articleIn,
  articlePath,
  findArticle,
  HUBS,
  isIndexable,
  translationsOf,
  type TArticle,
} from '@/lib/content';
import { fullDate } from '@/lib/dates';
import { inline } from '@/lib/markdown';
import { SITE, type TContentKind } from '@/lib/routes';
import { articleSchema, ogImageUrl, pageMetadata, titleFor, type IOgCard } from '@/lib/seo';
import { cn } from '@/lib/utils';
import { AdSlot } from '../ad-slot';
import { Callout, Faq } from '../blocks';
import { JsonLd } from '../json-ld';
import { LocaleLinks } from '../locale-links';
import { Crumb, Opening } from '../page-hero';
import { Contents, type IContentsItem } from './contents';
import { Device, RecipeTablet, StillFace, type TDevice } from './device';
import { WRAP } from './frame';
import { ArticleSection, has, isWide, Section, sectionsOf, type TSectionForm, type TT } from './parts';
import { StartCard } from './start';

// Use cases share on the porcelain use-case card; guides, devices, comparisons and docs on the graphite guide card.
const OG_TEMPLATE: Record<TContentKind, 'use' | 'guide'> = {
  for: 'use',
  on: 'guide',
  vs: 'guide',
  guides: 'guide',
  learn: 'guide',
};

async function eyebrowFor(a: TArticle, locale: TLocale): Promise<string> {
  const tc = await getTranslations({ locale, namespace: 'content' });
  if (locale !== 'en' || (a.kind === 'for' && !a.crumb)) return tc(`family.${a.kind}`);
  const ts = await getTranslations({ locale, namespace: 'site' });
  return ts(`article.eyebrow.${a.kind}`, { crumb: a.crumb ?? a.h1, n: a.minutes || 1 });
}

async function articleOg(a: TArticle): Promise<IOgCard> {
  return {
    template: OG_TEMPLATE[a.kind],
    kicker: await eyebrowFor(a, a.locale),
    title: a.ogTitle ?? a.h1,
    alt: a.h1,
  };
}

function resolve(kind: TContentKind, locale: string, slug: string): TArticle {
  const a = findArticle(kind, locale as TLocale, decodeURIComponent(slug));
  if (!a) notFound();
  return a;
}

export async function articleMetadata(kind: TContentKind, locale: string, slug: string): Promise<Metadata> {
  const a = resolve(kind, locale, slug);
  const og = await articleOg(a);
  const indexable = isIndexable(a);
  return pageMetadata({
    title: titleFor(a.h1, a.crumb, a.title),
    description: a.description,
    path: articlePath(kind, a.enSlug, a.locale),
    locale: a.locale,
    noindex: !indexable,
    article: true,
    alternates: indexable ? alternatesFor(kind, a.enSlug, a.locale) : [],
    og,
    ogAlt: a.h1,
  });
}

interface IRelated {
  href: string;
  label: string;
  lang?: string;
}

async function relatedLinks(a: TArticle): Promise<IRelated[]> {
  const tp = await getTranslations({ locale: 'en', namespace: 'page' });
  const SITE_PAGES: Record<string, string> = {
    '/embed': tp('embed.h1'),
    '/extension': tp('extension.h1'),
    '/kiosk': tp('kiosk.h1'),
    '/library': tp('library.h1'),
    '/pro': tp('pro.h1'),
    '/about': tp('about.h1'),
  };
  return a.related.map((href) => {
    const [, kind = '', enSlug = ''] = href.split('/');
    const known = (['for', 'on', 'vs', 'guides', 'learn'] as const).find((k) => k === kind);
    const source = known ? articleIn(known, enSlug, 'en') : undefined;
    const words = href.replace(/^\//u, '').replaceAll('/', ' · ').replaceAll('-', ' ');
    const label = source?.h1 ?? SITE_PAGES[href] ?? words;
    if (a.locale === 'en') return { href, label };
    const same = known ? articleIn(known, enSlug, a.locale) : undefined;
    if (same && known) return { href: articlePath(known, enSlug, a.locale), label: same.h1 };
    return { href, label: `${label} (${LOCALE_META.en.label})`, lang: 'en' };
  });
}

const FACE: Partial<Record<TArticle['mode'], string>> = { cook: 'bold', clock: 'flip', night: 'moon' };

const PHONES = new Set(['iphone-safari', 'ios-home-screen', 'android-chrome', 'samsung-internet']);
const deviceOf = (enSlug: string): TDevice => (PHONES.has(enSlug) ? 'phone' : enSlug === 'ipad' ? 'tablet' : 'laptop');

interface IView {
  a: TArticle;
  t: TT;
  tp: TT;
  sections: ReturnType<typeof sectionsOf>;
  // The way back, the headline and the short answer.
  head: ReactNode;
  // The first words of the text, under the opening.
  intro: ReactNode;
  limit: ReactNode;
  questions: (form?: TSectionForm) => ReactNode;
  related: readonly IRelated[];
  relatedTitle: string;
  byline: ReactNode;
}

function Links({ items, lines = false }: { items: readonly IRelated[]; lines?: boolean }) {
  return (
    <ul role="list" className="m-0 list-none p-0">
      {items.map((item) => (
        <li key={item.href} className={cn(lines && 'border-b border-line last:border-b-0')}>
          <a href={item.href} hrefLang={item.lang} className="inline-flex min-h-11 items-center py-1.5 type-body">
            <span lang={item.lang} className="at-link">
              {item.label}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

function Body({ children }: { children: ReactNode }) {
  return <div className={cn(WRAP, 'py-12 min-[900px]:py-20')}>{children}</div>;
}

// Text on the left, "On this page" and the related pages on the right; under the text on a phone.
function Reading({ view }: { view: IView }) {
  const { a, t, tp, sections } = view;
  const items: IContentsItem[] = [
    ...sections.flatMap((s) => (s.id && s.title ? [{ id: s.id, label: a.toc?.[s.id] ?? s.title }] : [])),
    { id: 's-limit', label: t('limit') },
    { id: 'faq', label: t('faq') },
  ];
  return (
    <Body>
      <div className="grid items-start gap-16 min-[900px]:grid-cols-[minmax(0,760px)_minmax(220px,300px)] min-[900px]:justify-between">
        <div className="grid min-w-0 gap-16">
          {view.intro}
          {sections.map((s, i) => (
            <ArticleSection key={s.id ?? i} section={s} a={a} t={t} tp={tp} />
          ))}
          {view.limit}
          {view.questions()}
          {view.byline}
        </div>
        <div className="grid gap-10 min-[900px]:sticky min-[900px]:top-6">
          <Contents title={t('toc')} items={items} />
          {view.related.length > 0 && (
            <section id="s-related" aria-labelledby="s-related-h" className="scroll-mt-6">
              <h2 id="s-related-h" className="m-0 mb-1 type-body font-semibold">
                {view.relatedTitle}
              </h2>
              <Links items={view.related} />
            </section>
          )}
        </div>
      </div>
    </Body>
  );
}

interface IHalf {
  key: string;
  node: ReactNode;
  wide?: boolean;
}

// Which parts fill the whole row: those with a table, and those left without a neighbour.
function alone(items: readonly IHalf[]): boolean[] {
  const out: boolean[] = [];
  let i = 0;
  while (i < items.length) {
    const next = items[i + 1];
    if (items[i]?.wide || !next || next.wide) {
      out.push(true);
      i += 1;
    } else {
      out.push(false, false);
      i += 2;
    }
  }
  return out;
}

// Parts in two columns, in reading order.
function Halves({ items }: { items: readonly IHalf[] }) {
  const full = alone(items);
  return (
    <div className="grid gap-x-18 gap-y-16 min-[900px]:grid-cols-2 min-[900px]:gap-y-20">
      {items.map((item, i) => (
        <div key={item.key} className={cn('min-w-0', full[i] && 'min-[900px]:col-span-2')}>
          {item.node}
        </div>
      ))}
    </div>
  );
}

function RelatedSection({ view, form }: { view: IView; form?: TSectionForm }) {
  if (view.related.length === 0) return view.byline;
  return (
    <Section id="s-related" title={view.relatedTitle} {...(form === 'split' ? { form, aside: view.byline } : {})}>
      <Links items={view.related} lines />
      {form !== 'split' && view.byline}
    </Section>
  );
}

async function UsePage({ view }: { view: IView }) {
  const { a, t, tp, sections } = view;
  const td = await getTranslations({ locale: a.locale, namespace: 'content.daylight' });
  const cook = a.mode === 'cook';
  const face = FACE[a.mode] ?? 'ring';
  return (
    <>
      <Opening light={{ p: 0.42 }}>
        <div className="grid items-center gap-10 py-6 pb-12 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1.07fr)] min-[900px]:gap-18 min-[900px]:py-12">
          <div className="grid min-w-0 gap-6">
            {view.head}
            <StartCard preset={a.preset} mode={a.mode} locale={a.locale} lengths />
          </div>
          <div className="grid justify-items-center gap-6 min-[900px]:py-8">
            <div aria-hidden="true">
              {cook ? (
                <StillFace face={face} size={560} tabletSize={400} phoneSize={300} />
              ) : (
                <StillFace face={face} size={440} tabletSize={360} phoneSize={280} />
              )}
            </div>
            {cook && <p className="m-0 text-center type-small text-ink-2">{td('cook.far')}</p>}
          </div>
        </div>
      </Opening>
      {a.steps ? (
        <Body>
          <div className="mb-16">{view.intro}</div>
          <Halves
            items={[
              ...sections.flatMap((s, i) => {
                const part = {
                  key: s.id ?? String(i),
                  node: <ArticleSection section={s} a={a} t={t} tp={tp} />,
                  wide: isWide(s) && !has(s, 'figures'),
                };
                if (!cook || !has(s, 'steps')) return [part];
                const picture = (
                  <RecipeTablet
                    name={td('cook.name')}
                    now={td('cook.now')}
                    next={td('cook.next')}
                    words={tp('glance.tab.awake')}
                    caption={td('cook.caption')}
                  />
                );
                return [part, { key: 'recipe', node: picture }];
              }),
              { key: 'faq', node: view.questions() },
              { key: 'limit', node: view.limit },
              { key: 'related', node: <RelatedSection view={view} /> },
            ]}
          />
        </Body>
      ) : (
        <Reading view={view} />
      )}
    </>
  );
}

function DevicePage({ view }: { view: IView }) {
  const { a, tp } = view;
  return (
    <>
      <Opening light={{ p: 0.5 }}>
        <div className="grid gap-10 pt-4 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,460px)] min-[900px]:gap-18">
          <div className="grid min-w-0 content-start gap-6 min-[900px]:pb-14">
            {view.head}
            <StartCard preset={a.preset} mode={a.mode} locale={a.locale} />
            {a.facts && a.facts.length > 0 && (
              <dl className="m-0 max-w-[640px]">
                {a.facts.map((fact) => (
                  <div
                    key={fact.label}
                    className="flex flex-wrap items-baseline justify-between gap-x-6 border-t border-edge py-2.5 type-body"
                  >
                    <dt>{fact.label}</dt>
                    <dd className="m-0 font-semibold">{fact.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          <div className="self-end min-[900px]:pt-8">
            <Device kind={deviceOf(a.enSlug)} words={tp('glance.tab.awake')} />
          </div>
        </div>
      </Opening>
      <Reading view={view} />
    </>
  );
}

async function ComparePage({ view }: { view: IView }) {
  const { a, t, tp, sections } = view;
  const td = await getTranslations({ locale: a.locale, namespace: 'content.daylight' });
  const us = a.compare?.cols.find((col) => col.us)?.name ?? 'AwakeTab';
  const side = (name: string, titles: ReadonlyArray<{ title: string }> | undefined) => (
    <>
      <h2 className="m-0 type-lead font-semibold">{td('use', { name })}</h2>
      <ul className="m-0 mt-2 grid max-w-[46ch] list-disc gap-1 ps-5 type-body">
        {(titles ?? []).slice(0, 3).map((pick) => (
          <li key={pick.title}>{pick.title}</li>
        ))}
      </ul>
    </>
  );
  const pair = sections.findIndex((s, i) => {
    const next = sections[i + 1];
    return has(s, 'picks') && next !== undefined && has(next, 'picks');
  });
  return (
    <>
      <Opening flat="sheet">
        <div className="grid gap-6 pt-4">
          {view.head}
          <div className="grid overflow-hidden rounded-panel min-[900px]:grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)] dark:shadow-[0_0_0_1.5px_var(--line)]">
            <div className="at-screen min-[900px]:order-last">
              <WindowLight p={0.02} glow={0.9} />
              <div className="relative z-1 px-5 py-7 min-[600px]:px-10">
                {side(us, a.picks?.us)}
                <div className="mt-5">
                  <StartCard preset={a.preset} mode={a.mode} locale={a.locale} />
                </div>
              </div>
            </div>
            <div className="bg-wall px-5 py-7 min-[600px]:px-10">{side(a.crumb ?? a.h1, a.picks?.them)}</div>
          </div>
        </div>
      </Opening>
      <Body>
        <div className="grid gap-16 min-[900px]:gap-20">
          {view.intro}
          {sections.map((s, i) => {
            if (pair >= 0 && i === pair + 1) return null;
            const next = i === pair ? sections[i + 1] : undefined;
            const section = <ArticleSection key={s.id ?? i} section={s} a={a} t={t} tp={tp} />;
            if (!next) return section;
            return (
              <div key={s.id ?? i} className="grid gap-16 min-[900px]:grid-cols-2">
                {section}
                <ArticleSection section={next} a={a} t={t} tp={tp} />
              </div>
            );
          })}
          <div className="grid max-w-[760px] gap-16">
            {view.limit}
            {view.questions()}
            <RelatedSection view={view} />
          </div>
        </div>
      </Body>
    </>
  );
}

function FixPage({ view }: { view: IView }) {
  const { a } = view;
  return (
    <>
      <Opening light={{ p: 0.56 }}>
        <div className="grid max-w-[720px] gap-7 py-6 pb-12 min-[900px]:py-12 min-[900px]:pb-16">
          {view.head}
          <StartCard preset={a.preset} mode={a.mode} locale={a.locale} row />
        </div>
      </Opening>
      <Reading view={view} />
    </>
  );
}

function LearnPage({ view }: { view: IView }) {
  const { a, t, tp, sections } = view;
  const table = a.enSlug === 'browser-support-matrix';
  return (
    <>
      <Opening {...(table ? { flat: 'sheet' as const } : { light: { p: 0.36 } })}>
        <div className="grid gap-7 py-4 pb-10 min-[900px]:grid-cols-[minmax(0,1fr)_auto] min-[900px]:items-end min-[900px]:gap-18 min-[900px]:pb-12">
          {view.head}
          <StartCard preset={a.preset} mode={a.mode} locale={a.locale} />
        </div>
      </Opening>
      <Body>
        <div className="grid gap-16 min-[900px]:gap-24">
          {view.intro}
          {sections.map((s, i) => (
            <ArticleSection
              key={s.id ?? i}
              section={s}
              form={isWide(s) || has(s, 'steps') ? 'plain' : 'split'}
              a={a}
              t={t}
              tp={tp}
            />
          ))}
          {view.limit}
          {view.questions('split')}
          <RelatedSection view={view} form="split" />
        </div>
      </Body>
    </>
  );
}

// Every article family has its own composition around the same parts: short answer, start, text, honest limit,
// questions, related pages, and who wrote it and when.
export async function ArticlePage({
  kind,
  locale: rawLocale,
  slug,
}: {
  kind: TContentKind;
  locale: string;
  slug: string;
}) {
  const a = resolve(kind, rawLocale, slug);
  const locale = a.locale;
  const english = locale === 'en';
  const t = await getTranslations({ locale, namespace: 'content' });
  const tp = await getTranslations({ locale, namespace: 'tool' });
  const path = articlePath(kind, a.enSlug, locale);
  const canonical = `${SITE}${path}`;
  const hub = HUBS[kind];
  const homeHref = localePath(locale, '/');
  const crumbLabel = a.crumb ?? a.h1;
  const back = english ? { href: `/${kind}`, label: hub.crumb } : { href: homeHref, label: 'AwakeTab' };
  const breadcrumbs = english
    ? [
        { name: 'AwakeTab', url: SITE },
        { name: hub.crumb, url: `${SITE}/${kind}` },
        { name: crumbLabel, url: canonical },
      ]
    : [
        { name: 'AwakeTab', url: `${SITE}${homeHref}` },
        { name: crumbLabel, url: canonical },
      ];
  const translations = translationsOf(kind, a.enSlug);
  const verified = a.lastVerified ? fullDate(a.lastVerified, locale) : null;
  const stale = a.lastVerified !== undefined && Date.now() - Date.parse(a.lastVerified) > 180 * 86_400_000;
  const facts = [
    t('byline', { name: 'Soubhik Biswas' }),
    t('updated', { date: fullDate(a.updated ?? a.published, locale) }),
    ...(verified ? [t('verified', { date: verified })] : []),
    ...(stale ? [t('stale')] : []),
  ];
  const pending = !english && !a.reviewed;
  const view: IView = {
    a,
    t,
    tp,
    sections: sectionsOf(a),
    head: (
      <div>
        <Crumb href={back.href} label={back.label} name={t('breadcrumb')} />
        <h1 className="m-0 max-w-[24ch] type-title">{a.h1}</h1>
        <p className="m-0 mt-4 max-w-[54ch] at-lead">{a.description}</p>
      </div>
    ),
    intro: (
      <div className="at-prose type-body empty:hidden">
        {pending && (
          <p role="note" data-translation-pending="" className="type-small text-ink-2">
            {t('translation.pending')}{' '}
            {translations.en && (
              <a href={translations.en} hrefLang="en">
                {t('translation.original')}
              </a>
            )}
          </p>
        )}
        {a.lead && <p dangerouslySetInnerHTML={{ __html: inline(a.lead) }} />}
        {a.toolNote && <p dangerouslySetInnerHTML={{ __html: inline(a.toolNote) }} />}
      </div>
    ),
    limit: (
      <Callout id="s-limit" tone="info" title={t('limit')} as="aside" className="max-w-[760px] self-start">
        {a.honestLimit}
      </Callout>
    ),
    questions: (form = 'plain') => (
      <Section id="faq" title={t('faq')} form={form}>
        <Faq items={a.faq.map((f) => ({ q: f.q, a: <span dangerouslySetInnerHTML={{ __html: inline(f.a) }} /> }))} />
      </Section>
    ),
    related: await relatedLinks(a),
    relatedTitle: kind === 'for' ? t('related.for') : t('related._'),
    byline: (
      <p className="m-0 type-small text-ink-2">
        {facts.map((fact) => (
          <Fragment key={fact}>{fact} · </Fragment>
        ))}
        <a href="/about" className="at-link">
          {t('author.about')}
        </a>
      </p>
    ),
  };
  return (
    <div className="at-page bg-sheet">
      <LocaleLinks links={translations} />
      <JsonLd
        schema={articleSchema({
          canonical,
          title: a.h1,
          description: a.description,
          locale,
          published: a.published,
          image: `${SITE}${ogImageUrl(await articleOg(a), locale)}`,
          ...(a.updated ? { updated: a.updated } : {}),
          ...(a.faq.length > 0 ? { faq: a.faq } : {}),
          breadcrumbs,
        })}
      />
      {kind === 'for' && <UsePage view={view} />}
      {kind === 'on' && <DevicePage view={view} />}
      {kind === 'vs' && <ComparePage view={view} />}
      {kind === 'guides' && <FixPage view={view} />}
      {kind === 'learn' && <LearnPage view={view} />}
      <div className={cn(WRAP, 'pb-16 empty:hidden')}>
        <AdSlot label={t('ad')} empty={t('daylight.adEmpty')} />
      </div>
    </div>
  );
}
