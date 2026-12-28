import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { HelpSearch, type IHelpEntry } from '@/components/site/help-search';
import { JsonLd } from '@/components/site/json-ld';
import { LinkRows, Section } from '@/components/site/page-parts';
import { articlePath, articles, changelog, HELP_CHIPS, HELP_TOPICS, helpSearchEntries } from '@/lib/content';
import { PRO_ENABLED } from '@/lib/features';
import { CONTENT_KINDS, panelHref, ROUTES, SITE } from '@/lib/routes';
import { articleSchema, englishOnly, pageMetadata, titleFor } from '@/lib/seo';

// Billing help only exists with Pro, so the free build's copy leaves it out.
const FREE = PRO_ENABLED ? '' : 'Free';
// The page shows the three causes itself, so this topic is only in the search.
const CAUSES = '/learn/honest-limits';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: 'en', namespace: 'site.help' });
  return pageMetadata({
    title: titleFor(t('h1')),
    description: t(`description${FREE}`),
    path: ROUTES.help,
    og: { template: 'guide', kicker: t('eyebrow'), title: t('h1'), sub: t('ogSub') },
  });
}

export default async function HelpPage({ params }: { params: Promise<{ locale: string }> }) {
  await englishOnly(params);
  const t = await getTranslations({ locale: 'en', namespace: 'site.help' });
  const td = await getTranslations({ locale: 'en', namespace: 'page.daylight.help' });
  const tf = await getTranslations({ locale: 'en', namespace: 'site.foot' });
  const updated = changelog()[0]?.date;

  const about = new Map<string, { line: string; group: string }>();
  for (const kind of CONTENT_KINDS)
    for (const a of articles(kind))
      if (a.locale === 'en')
        about.set(articlePath(kind, a.enSlug, 'en'), { line: a.description, group: td(`group.${kind}`) });
  for (const topic of HELP_TOPICS)
    about.set(topic.href, { line: topic.line, group: about.get(topic.href)?.group ?? td('group.page') });
  const topics: IHelpEntry[] = helpSearchEntries().map((entry) => ({
    ...entry,
    line: about.get(entry.href)?.line ?? '',
    group: about.get(entry.href)?.group ?? td('group.page'),
  }));

  return (
    <>
      <JsonLd
        schema={articleSchema({
          canonical: `${SITE}${ROUTES.help}`,
          title: t('h1'),
          description: t(`description${FREE}`),
          locale: 'en',
          published: '2026-09-09',
          ...(updated ? { updated } : {}),
          breadcrumbs: [
            { name: 'AwakeTab', url: SITE },
            { name: t('eyebrow'), url: `${SITE}${ROUTES.help}` },
          ],
        })}
      />
      <HelpSearch
        topics={topics}
        chips={HELP_CHIPS}
        tries={[td('try.battery'), td('try.ipad'), td('try.extension')]}
        feedback={panelHref('feedback')}
        labels={{
          h1: t('h1'),
          page: t('eyebrow'),
          search: t('searchLabel'),
          placeholder: td('placeholder'),
          clear: td('clear'),
          often: td('often'),
          results: td('results'),
          one: t('one', { q: '{q}' }),
          many: t('many', { n: '{n}', q: '{q}' }),
          zero: td('zero'),
          none: td('none', { q: '{q}' }),
          noneHint: td('noneHint'),
          ways: [
            { term: td('ways.dark.term'), label: td('ways.dark.link'), href: CAUSES },
            { term: td('ways.device.term'), label: td('ways.device.link'), href: ROUTES.devices },
            { term: td('ways.browser.term'), label: tf('links.support'), href: ROUTES.support },
            { term: td('ways.other.term'), label: td('ways.other.link'), href: '#still-stuck' },
          ],
          stuck: t('stuck'),
          stuckBody: td('stuck.body'),
          stuckMore: td('stuck.more'),
          feedback: tf('feedback'),
          tell: {
            h1: td('tell.h1'),
            lead: td('tell.lead'),
            write: td('tell.write'),
            steps: [td('tell.status'), td('tell.before'), td('tell.expected')],
            sent: td('tell.sent'),
            fields: (['browser', 'device', 'sessions', 'version'] as const).map(
              (key) => [td(`tell.field.${key}.name`), td(`tell.field.${key}.text`)] as const,
            ),
            note: td('tell.note'),
            back: td('tell.back'),
          },
        }}
      >
        <Section id="help-dark" h={td('dark.title')} sub={td('dark.sub')}>
          <ol className="m-0 grid list-none gap-6 p-0 min-[1000px]:grid-cols-3 min-[1000px]:gap-12">
            {(['hidden', 'lid', 'browser'] as const).map((key) => (
              <li key={key} className="border-t-2 border-ink py-5">
                <h3 className="m-0 type-subhead">{td(`dark.${key}.title`)}</h3>
                <p className="m-0 mt-1 max-w-[68ch]">{td(`dark.${key}.body`)}</p>
              </li>
            ))}
          </ol>
          <p className="m-0 mt-2">
            <a href={CAUSES} className="at-link inline-flex min-h-11 items-center">
              {td('dark.more')}
            </a>
          </p>
        </Section>
        <Section id="help-popular" h={td('more')} className="pt-0 min-[600px]:pt-0">
          <LinkRows
            className="min-[1000px]:grid min-[1000px]:grid-cols-2 min-[1000px]:gap-x-16"
            items={HELP_TOPICS.filter((topic) => topic.href !== CAUSES).map(({ href, title, line }) => ({
              href,
              title,
              line,
            }))}
          />
        </Section>
      </HelpSearch>
    </>
  );
}
