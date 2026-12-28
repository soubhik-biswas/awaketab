import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { CodeBlock } from '@/components/site/article/code-block';
import { WRAP } from '@/components/site/article/frame';
import { Callout, DataTable, html, tx } from '@/components/site/blocks';
import { JsonLd } from '@/components/site/json-ld';
import { Opening } from '@/components/site/page-hero';
import { Page, Section } from '@/components/site/page-parts';
import { Button } from '@/components/ui/button';
import { inline, tokenize } from '@/lib/markdown';
import { ROUTES, SITE, SOURCE_URL } from '@/lib/routes';
import { articleSchema, englishOnly, pageMetadata, titleFor } from '@/lib/seo';
import { LockDemo } from './lock-demo';

const CODE = `import { createWakeLock } from '@awaketab/wake';

const lock = createWakeLock();
lock.on('change', ({ to, advice }) => {
  status.textContent = to;
  if (advice) hint.textContent = advice;
});
start.onclick = () => lock.request();
stop.onclick = () => lock.release();`;
const REACT = `import { useWakeLock } from '@awaketab/wake/react';

const { state, supported, request, release } =
  useWakeLock();`;
const OPTIONS = ['fallback', 'reacquireOnVisible', 'retry', 'nudgeIntervalMs'] as const;
const VERSUS = ['release', 'native', 'state', 'reason', 'fallback', 'size', 'types', 'adapters'] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: 'en', namespace: 'page.library' });
  return pageMetadata({
    title: titleFor(t('h1')),
    description: t('description'),
    path: ROUTES.library,
    og: { template: 'guide', kicker: 'Open source', title: t('h1') },
  });
}

export default async function LibraryPage({ params }: { params: Promise<{ locale: string }> }) {
  await englishOnly(params);
  const t = await getTranslations({ locale: 'en', namespace: 'page.library' });
  const td = await getTranslations({ locale: 'en', namespace: 'page.daylight.library' });
  const tc = await getTranslations({ locale: 'en', namespace: 'content' });
  const canonical = `${SITE}${ROUTES.library}`;
  const block = (file: string, code: string, lang: string) => (
    <CodeBlock
      file={file}
      lines={code.split('\n').map((l) => tokenize(l, lang))}
      copy={tc('copy')}
      copied={tc('copied')}
      copyLabel={tc('copyFile', { file })}
      scrollLabel={tc('codeScroll', { file })}
    />
  );
  return (
    <>
      <JsonLd
        schema={articleSchema({
          canonical,
          title: t('h1'),
          description: t('description'),
          locale: 'en',
          published: '2026-09-09',
          breadcrumbs: [
            { name: 'AwakeTab', url: SITE },
            { name: t('h1'), url: canonical },
          ],
        })}
      />
      <Page>
        <Opening>
          <div className="grid gap-8 pt-4 pb-10 min-[1000px]:grid-cols-2 min-[1000px]:items-center min-[1000px]:gap-16 min-[1000px]:pt-6 min-[1000px]:pb-14">
            <div className="min-w-0">
              <p className="m-0 mb-2 font-mono font-semibold">@awaketab/wake</p>
              <h1 className="m-0 type-title">{td('h1')}</h1>
              <p className="m-0 mt-4.5 at-lead">{td('lead')}</p>
              <div className="mt-6 mb-4 flex flex-wrap gap-3">
                <Button asChild size="lg" className="w-full min-[600px]:w-auto">
                  <a href={SOURCE_URL}>{td('github')}</a>
                </Button>
                <Button asChild variant="secondary" size="lg" className="w-full min-[600px]:w-auto">
                  <a href="/learn/screen-wake-lock-api-guide">{td('guide')}</a>
                </Button>
              </div>
              <p className="m-0 type-small">{td('facts')}</p>
            </div>
            <div className="min-w-0">{block('main.js', CODE, 'js')}</div>
          </div>
        </Opening>

        <Section id="lib-install">
          <div className="grid gap-6 min-[1000px]:grid-cols-[4fr_7fr] min-[1000px]:gap-18">
            <div className="min-w-0">
              <h2 className="m-0 mb-3 type-heading">{td('install.title')}</h2>
              <p className="m-0 max-w-[68ch]">{td.rich('install.body', { code: (c) => <Mono>{c}</Mono> })}</p>
            </div>
            <div className="grid min-w-0 gap-4">
              {block(td('install.now'), 'pnpm -F @awaketab/wake build', 'sh')}
              {block(td('install.later'), 'npm install @awaketab/wake', 'sh')}
            </div>
          </div>
        </Section>

        <section
          id="lib-states"
          aria-label={td('demo.title')}
          className="scroll-mt-6 bg-wall-hi py-12 [--hole:var(--wall-hi)] min-[1000px]:py-16"
        >
          <div className={WRAP}>
            <LockDemo
              labels={{
                title: td('demo.title'),
                browser: td('demo.browser'),
                browsers: { real: td('demo.real'), refuses: td('demo.refuses'), none: td('demo.none') },
                states: td('demo.states'),
                state: {
                  idle: td('demo.state.idle'),
                  requesting: td('demo.state.requesting'),
                  held: td('demo.state.held'),
                  lost: td('demo.state.lost'),
                  denied: td('demo.state.denied'),
                  unsupported: td('demo.state.unsupported'),
                  fallback: td('demo.state.fallback'),
                },
                hide: td('demo.hide'),
                show: td('demo.show'),
                log: td('demo.log'),
                empty: td('demo.empty'),
              }}
            />
          </div>
        </section>

        <Section id="lib-use">
          <div className="grid gap-12 min-[1000px]:grid-cols-2 min-[1000px]:gap-18">
            <div className="min-w-0">
              <h2 className="m-0 mb-3 type-heading">{td('adapters.title')}</h2>
              <p className="m-0 mb-4 max-w-[68ch]">{td('adapters.body')}</p>
              {block('Timer.jsx', REACT, 'js')}
            </div>
            <div className="min-w-0">
              <h2 className="m-0 mb-3 type-heading">{td('options.title')}</h2>
              <DataTable
                label={td('options.title')}
                cols={[td('options.name'), td('options.default'), td('options.does')]}
                template="1.2fr 1fr 1.6fr"
                rows={OPTIONS.map((key) => [
                  tx(<Mono>{key}</Mono>, true),
                  tx(td(`options.${key}.default`)),
                  tx(td(`options.${key}.does`)),
                ])}
              />
            </div>
          </div>
        </Section>

        <Section id="lib-compare" h={td('versus.title')}>
          <DataTable
            label={td('versus.title')}
            cols={[td('versus.feature'), '@awaketab/wake', 'NoSleep.js 0.12.0']}
            template="1fr 1.4fr 1.2fr"
            mark={1}
            rows={VERSUS.map((key) => [
              tx(td(`versus.${key}.name`), true),
              html(inline(td(`versus.${key}.us`))),
              html(inline(td(`versus.${key}.them`))),
            ])}
          />
        </Section>

        <Section label={td('limits.title')} className="pt-0 min-[600px]:pt-0">
          <Callout tone="info" title={td('limits.title')} className="max-w-[860px]">
            {td('limits.body')}
          </Callout>
        </Section>
      </Page>
    </>
  );
}

const Mono = ({ children }: { children: ReactNode }) => (
  <code className="font-mono text-[0.92em] font-medium wrap-anywhere">{children}</code>
);
