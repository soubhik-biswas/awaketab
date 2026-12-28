import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { WRAP } from '@/components/site/article/frame';
import { JsonLd } from '@/components/site/json-ld';
import { LengthOpening } from '@/components/site/lists/length-opening';
import { LengthBars } from '@/components/site/lists/lengths';
import { PRESET_ROUTES, SITE, type TPresetRoute } from '@/lib/routes';
import { articleSchema, englishOnly, pageMetadata, titleFor } from '@/lib/seo';
import { cn } from '@/lib/utils';

const ROUTES: Record<TPresetRoute, { key: string; words: string; minutes: number; short: string }> = {
  '15m': { key: 'p15._', words: '15 minutes', minutes: 15, short: '15 min' },
  '30m': { key: 'p30._', words: '30 minutes', minutes: 30, short: '30 min' },
  '45m': { key: 'p45._', words: '45 minutes', minutes: 45, short: '45 min' },
  '1h': { key: 'p60._', words: '1 hour', minutes: 60, short: '1 h' },
  '2h': { key: 'p120._', words: '2 hours', minutes: 120, short: '2 h' },
  '4h': { key: 'p240._', words: '4 hours', minutes: 240, short: '4 h' },
  '8h': { key: 'eightHour', words: '8 hours', minutes: 480, short: '8 h' },
};

type TParams = Promise<{ locale: string; preset: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return PRESET_ROUTES.map((preset) => ({ locale: 'en', preset }));
}

const route = (slug: string) => ROUTES[slug as TPresetRoute];

export async function generateMetadata({ params }: { params: TParams }): Promise<Metadata> {
  const { preset } = await params;
  const r = route(preset);
  const t = await getTranslations({ locale: 'en', namespace: 'page.preset' });
  const tt = await getTranslations({ locale: 'en', namespace: 'tool.preset' });
  const label = tt(r.key);
  return pageMetadata({
    title: titleFor(`Keep your screen awake for ${r.words}`),
    description: t('description', { label }),
    path: `/${preset}`,
    og: { image: 'og-01', alt: 'AwakeTab clock showing 38:12 left' },
  });
}

// A length page: the length ready to start, the other lengths, what happens at the end and what it needs.
export default async function Page({ params }: { params: TParams }) {
  await englishOnly(params);
  const { preset: slug } = await params;
  const r = route(slug);
  const t = await getTranslations({ locale: 'en', namespace: 'page.preset' });
  const tt = await getTranslations({ locale: 'en', namespace: 'tool' });
  const label = tt(`preset.${r.key}`);
  const h1 = `Keep your screen awake for ${r.words}`;
  const canonical = `${SITE}/${slug}`;
  const over = r.words === '1 hour' ? 'the hour is' : `the ${r.words} are`;
  return (
    <div className="at-page bg-sheet">
      <JsonLd
        schema={articleSchema({
          canonical,
          title: h1,
          description: t('description', { label }),
          locale: 'en',
          published: '2026-09-09',
          breadcrumbs: [
            { name: 'AwakeTab', url: SITE },
            { name: label, url: canonical },
          ],
        })}
      />
      <LengthOpening h1={h1} minutes={r.minutes} />
      <div className={cn(WRAP, 'grid gap-16 py-12 min-[900px]:gap-24 min-[900px]:py-20')}>
        <section id="lengths" aria-labelledby="lengths-h" className="scroll-mt-6">
          <h2 id="lengths-h" className="m-0 mb-1 type-heading">
            Seven lengths, one tap each
          </h2>
          <LengthBars
            current={`/${slug}`}
            items={PRESET_ROUTES.map((s) => ({ href: `/${s}`, label: ROUTES[s].short, minutes: ROUTES[s].minutes }))}
          />
        </section>
        <div className="grid gap-12 min-[900px]:grid-cols-2 min-[900px]:gap-11">
          <section id="about" aria-labelledby="about-h" className="scroll-mt-6">
            <h2 id="about-h" className="m-0 mb-3 type-heading">
              When {over} up
            </h2>
            <p className="m-0 max-w-[62ch] type-body">
              A soft chime plays, the status reads “{tt('glance.tab.up')}”, and your usual screen timeout takes over
              again. To carry on, add 5 minutes, 15 minutes or an hour, or start again.
            </p>
          </section>
          <section id="s-limit" aria-labelledby="needs-h" className="scroll-mt-6">
            <h2 id="needs-h" className="m-0 mb-3 type-heading">
              What it needs from you
            </h2>
            <p className="m-0 max-w-[62ch] type-body">
              Keep this tab visible and the device open. A hidden tab, a closed laptop lid or a work policy can still
              let the screen sleep or lock. The status says “{tt('glance.tab.awake')}” only while the browser confirms
              it.
            </p>
            <p className="m-0 mt-1 type-body">
              <a href="/learn/honest-limits" className="inline-flex min-h-11 items-center">
                <span className="at-link">Read the honest limits</span>
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
