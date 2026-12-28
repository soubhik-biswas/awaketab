import { Hourglass } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import matrix from '../../../../../extension/data/support-matrix.json';
import { DataTable, Faq, no, Steps, tx, yes } from '@/components/site/blocks';
import { JsonLd } from '@/components/site/json-ld';
import { Opening } from '@/components/site/page-hero';
import { Crosses, Defs, Page, Section } from '@/components/site/page-parts';
import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import { ROUTES, SITE, toolHref } from '@/lib/routes';
import { englishOnly, pageMetadata, softwareSchema, titleFor } from '@/lib/seo';
import { PopupPicture, ToolbarIcon } from './popup-picture';

// The one support data file the extension's own manifest reads its minimum version from.
const MIN_VERSION = matrix.extension.minimumChromeVersion;
const PERMISSIONS = ['power', 'alarms', 'storage', 'offscreen', 'activeTab', 'sites'] as const;
const BADGES = [
  { id: 'none' },
  { id: 'awake', text: '38', tone: 'awake' },
  { id: 'paused', text: 'II', tone: 'paused' },
  { id: 'blocked', text: '!', tone: 'blocked' },
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: 'en', namespace: 'page.extension' });
  return pageMetadata({
    title: titleFor(t('h1')),
    description: t('description'),
    path: ROUTES.extension,
    og: {
      template: 'guide',
      kicker: 'Chrome & Edge',
      title: 'Stays awake when the tab isn’t in front.',
      sub: 'Time left on your toolbar',
    },
  });
}

export default async function ExtensionPage({ params }: { params: Promise<{ locale: string }> }) {
  await englishOnly(params);
  const t = await getTranslations({ locale: 'en', namespace: 'page.extension' });
  const td = await getTranslations({ locale: 'en', namespace: 'page.daylight.extension' });
  const canonical = `${SITE}${ROUTES.extension}`;
  const site = td('adds.site');
  const ext = td('adds.extension');
  return (
    <>
      <JsonLd
        schema={softwareSchema({
          canonical,
          name: t('h1'),
          description: t('description'),
          operatingSystem: 'Windows, macOS, Linux, ChromeOS',
          breadcrumbs: [
            { name: 'AwakeTab', url: SITE },
            { name: t('h1'), url: canonical },
          ],
        })}
      />
      <Page>
        <Opening light={{ p: 0.6, glow: 0.8 }}>
          <div className="grid gap-10 pt-4 min-[1000px]:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] min-[1000px]:items-center min-[1000px]:gap-18">
            <div className="min-[1000px]:pt-4 min-[1000px]:pb-14">
              <h1 className="m-0 type-title">{td('h1')}</h1>
              <p className="m-0 mt-4.5 at-lead">{td('lead')}</p>
              <div className="mt-7 flex gap-4 border-y-[1.5px] border-edge py-4">
                <Hourglass className="mt-0.5 size-6 flex-none" strokeWidth={1.75} aria-hidden="true" />
                <div className="min-w-0">
                  <h2 className="m-0 type-subhead">{td('review.title')}</h2>
                  <p className="m-0 max-w-[48ch]">{td('review.body')}</p>
                </div>
              </div>
              <Button asChild size="lg" className="mt-6 w-full min-[600px]:w-auto">
                <a href={toolHref()}>{td('website')}</a>
              </Button>
            </div>
            <PopupPicture label={td('picture.label')} tab={td('picture.tab')} status={td('picture.status')} />
          </div>
        </Opening>

        <Section id="ext-features" h={td('adds.title')}>
          <DataTable
            label={td('adds.title')}
            cols={[td('adds.question'), site, ext]}
            template="2fr 1fr 1fr"
            rows={[
              [tx(td('adds.view')), yes(td('yes')), yes(td('yes'))],
              [tx(td('adds.otherTab')), no(td('no')), yes(td('yes'))],
              [tx(td('adds.otherApp')), no(td('adds.mini')), yes(td('yes'))],
              [tx(td('adds.closed')), no(td('no')), no(td('no'))],
              [tx(td('adds.lid')), no(td('no')), no(td('no'))],
            ]}
          />
        </Section>

        <Section id="ext-badge" h={td('badge.title')}>
          <div className="grid gap-6 min-[1000px]:grid-cols-[3fr_2fr] min-[1000px]:gap-18">
            <ul
              role="list"
              className="m-0 grid list-none grid-cols-2 gap-x-4 gap-y-6 p-0 min-[600px]:grid-cols-4 min-[1000px]:self-start"
            >
              {BADGES.map((badge) => (
                <li key={badge.id} className="grid content-start justify-items-start gap-1 leading-[1.35]">
                  <ToolbarIcon large {...('text' in badge ? { text: badge.text, tone: badge.tone } : {})} />
                  <b className="font-semibold">{td(`badge.${badge.id}.name`)}</b>
                  <span className="type-small text-ink-2">{td(`badge.${badge.id}.means`)}</span>
                </li>
              ))}
            </ul>
            <p className="m-0 max-w-[68ch] leading-[1.8]">
              {td.rich('badge.more', { kbd: (chunks) => <Kbd>{chunks}</Kbd> })}
            </p>
          </div>
        </Section>

        <Section>
          <div className="grid gap-12 min-[600px]:grid-cols-2 min-[1000px]:grid-cols-[6fr_5fr] min-[1000px]:gap-24">
            <div id="ext-steps" className="scroll-mt-6">
              <h2 className="m-0 mb-4 type-heading">{td('steps.title')}</h2>
              <Steps
                items={[
                  { title: t('steps.install.title'), body: td('steps.install', { version: MIN_VERSION }) },
                  { title: t('steps.pin.title'), body: t('steps.pin.body') },
                  { title: t('steps.press.title'), body: t('steps.press.body') },
                ]}
              />
            </div>
            <div>
              <h2 className="m-0 mb-4 type-heading">{td('cannot.title')}</h2>
              <Crosses
                items={[
                  { key: 'closed', text: td('cannot.closed') },
                  { key: 'lid', text: td('cannot.lid') },
                  { key: 'presence', text: td('cannot.presence') },
                  {
                    key: 'firefox',
                    text: (
                      <span id="ext-ff">
                        {td('cannot.firefox')}{' '}
                        <a href="/on/firefox" className="at-link">
                          {t('firefox.link')}
                        </a>
                      </span>
                    ),
                  },
                ]}
              />
            </div>
          </div>
        </Section>

        <Section id="ext-permissions" h={t('permissions.title')} sub={t('permissions.lead')}>
          <Defs
            className="min-[1000px]:grid min-[1000px]:grid-cols-2 min-[1000px]:gap-x-12"
            items={PERMISSIONS.map((key) => {
              const [name = '', why = ''] = t(`permissions.${key}`).split(' — ');
              return { key, term: name, text: why.charAt(0).toUpperCase() + why.slice(1) };
            })}
          />
          <p className="m-0 mt-6 max-w-[68ch]">
            {t('privacy')}{' '}
            <a href={`${ROUTES.privacy}#extension`} className="at-link">
              {td('privacyLink')}
            </a>
          </p>
        </Section>

        <Section id="ext-faq" h={t('faq.title')}>
          <Faq
            className="max-w-[760px]"
            items={[1, 2, 3, 4, 5].map((n) => ({ q: t(`faq.q${String(n)}`), a: t(`faq.a${String(n)}`) }))}
          />
        </Section>
      </Page>
    </>
  );
}
