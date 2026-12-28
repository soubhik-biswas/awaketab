import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { faceName, type TFaceId } from '@/components/face';
import { JsonLd } from '@/components/site/json-ld';
import { Opening } from '@/components/site/page-hero';
import { Page, Section } from '@/components/site/page-parts';
import { SiteFace } from '@/components/site/site-face';
import { Button } from '@/components/ui/button';
import { changelog } from '@/lib/content';
import { fullDate } from '@/lib/dates';
import { ROUTES, SITE, toolHref } from '@/lib/routes';
import { articleSchema, englishOnly, pageMetadata, titleFor } from '@/lib/seo';
import { cn } from '@/lib/utils';

// The release that brought these faces shows some of them; any other latest release is words alone.
const FACES_RELEASE = 'number-motion-faces';
const NEW_FACES: readonly TFaceId[] = [
  'countup',
  'slot',
  'digitroll',
  'dotmatrix',
  'stopwatch',
  'dice',
  'abacus',
  'scoreboard',
  'calendar',
  'elevator',
  'dial',
  'particles',
];

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: 'en', namespace: 'page.changelog' });
  const ts = await getTranslations({ locale: 'en', namespace: 'site.changelog' });
  return pageMetadata({
    title: titleFor(ts('h1')),
    description: t('description'),
    path: ROUTES.changelog,
    og: { image: 'og-08', alt: ts('ogAlt') },
  });
}

function Items({ items, className }: { items: readonly string[]; className?: string }) {
  return (
    <div className={cn('at-prose', className)}>
      <ul>
        {items.map((markup, i) => (
          <li key={i} dangerouslySetInnerHTML={{ __html: markup }} />
        ))}
      </ul>
    </div>
  );
}

// Every release fragment from the repository's changelog folder, newest first.
export default async function ChangelogPage({ params }: { params: Promise<{ locale: string }> }) {
  await englishOnly(params);
  const t = await getTranslations({ locale: 'en', namespace: 'page.changelog' });
  const ts = await getTranslations({ locale: 'en', namespace: 'site' });
  const td = await getTranslations({ locale: 'en', namespace: 'page.daylight.changelog' });
  const [latest, ...earlier] = changelog();
  const canonical = `${SITE}${ROUTES.changelog}`;
  const kind = (entry: { release?: string | undefined; type: 'new' | 'fixed' | 'changed' }) =>
    [td(`kind.${entry.type}`), entry.release ? `v${entry.release}` : null].filter(Boolean).join(' · ');
  return (
    <>
      <JsonLd
        schema={articleSchema({
          canonical,
          title: t('h1'),
          description: t('description'),
          locale: 'en',
          published: '2026-09-09',
          ...(latest ? { updated: latest.date } : {}),
          breadcrumbs: [
            { name: 'AwakeTab', url: SITE },
            { name: t('h1'), url: canonical },
          ],
        })}
      />
      <Page>
        <Opening light={{ p: 0.66, glow: 0.8 }}>
          <div className="pt-6 pb-12">
            <h1 className="m-0 type-title">{ts('changelog.h1')}</h1>
            <p className="m-0 mt-3">
              {ts('changelog.lead')}{' '}
              <a href={ROUTES.rss} className="at-link">
                {td('rss')}
              </a>
            </p>
          </div>
        </Opening>

        {latest && (
          <Section label={td('latest')} className="min-[600px]:pb-14">
            <p className="m-0">
              <time dateTime={latest.date}>{fullDate(latest.date)}</time> · {kind(latest)}
            </p>
            <h2 id={`rel-${latest.id}`} className="m-0 mt-2 mb-7 max-w-[20em] type-title text-balance">
              {latest.title}
            </h2>
            {latest.id.includes(FACES_RELEASE) && (
              <ul
                role="list"
                aria-label={td('faces')}
                className="m-0 mb-7 grid list-none grid-cols-3 gap-3 p-0 min-[700px]:grid-cols-6"
              >
                {NEW_FACES.map((face) => (
                  <li
                    key={face}
                    className="flex aspect-[1.12] min-w-0 items-center justify-center overflow-hidden rounded-panel bg-linear-to-r from-wall-hi to-wall inset-ring inset-ring-line"
                  >
                    <span role="img" aria-label={faceName(face)}>
                      <SiteFace
                        face={face}
                        size={156}
                        tabletSize={88}
                        phoneSize={92}
                        total={3600}
                        remain={2292}
                        state="running"
                        motion="off"
                        bare
                      />
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <Items items={latest.items} className="mb-6 max-w-[68ch]" />
            <Button asChild size="md" className="w-full min-[600px]:w-auto">
              <a href={toolHref()}>{ts('cta._')}</a>
            </Button>
          </Section>
        )}

        <Section>
          <h2 className="sr-only">{td('earlier')}</h2>
          <ol className="m-0 list-none p-0">
            {earlier.map((entry, i) => (
              <li
                key={entry.id}
                id={`rel-${entry.id}`}
                className="grid scroll-mt-6 gap-1 border-t border-line py-7 min-[600px]:grid-cols-[180px_minmax(0,1fr)_auto] min-[600px]:gap-6 min-[1000px]:grid-cols-[300px_minmax(0,1fr)_auto]"
              >
                <time
                  dateTime={entry.date}
                  className={cn('font-semibold', earlier[i - 1]?.date === entry.date && 'min-[600px]:opacity-0')}
                >
                  {fullDate(entry.date)}
                </time>
                <div className="min-w-0">
                  <h3 className="m-0 mb-2 type-subhead">{entry.title}</h3>
                  <Items items={entry.items} />
                </div>
                <span className="type-small text-ink-2 max-[599px]:order-first">{kind(entry)}</span>
              </li>
            ))}
          </ol>
        </Section>
      </Page>
    </>
  );
}
