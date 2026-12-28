import { SlidersHorizontal, X } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { START, WRAP } from '@/components/site/article/frame';
import { StartLink } from '@/components/site/article/start';
import { EndsAt } from '@/components/site/ends-at';
import { RemovedSetup } from '@/components/site/lists/removed';
import { Opening } from '@/components/site/page-hero';
import { SiteFace } from '@/components/site/site-face';
import { Button } from '@/components/ui/button';
import { englishOnly, pageMetadata, titleFor } from '@/lib/seo';
import { parseSetup, setupToolHref } from '@/lib/share-setup';
import { cn } from '@/lib/utils';

type TParams = Promise<{ locale: string; setup: string }>;

export async function generateMetadata({ params }: { params: TParams }): Promise<Metadata> {
  const { setup } = await params;
  const t = await getTranslations({ locale: 'en', namespace: 'site' });
  const found = parseSetup(decodeURIComponent(setup));
  return pageMetadata({
    title: titleFor(found ? t('share.h1') : t('sys.removed.h1')),
    description: found ? t('share.description') : t('sys.removed.description'),
    path: `/s/${setup}`,
    noindex: true,
    og: found
      ? {
          template: 'shared',
          kicker: t('share.eyebrow'),
          title: t('share.ogTitle'),
          sub: t('share.ogSub'),
          face: found.face,
          minutes: found.minutes,
        }
      : { image: 'og-01', alt: 'AwakeTab clock showing 38:12 left' },
  });
}

// A shared setup: the face waits, ready, and Start opens the timer with it. An unreadable or turned-off code shows
// the "setup removed" page.
export default async function Page({ params }: { params: TParams }) {
  await englishOnly(params);
  const { setup: code } = await params;
  const setup = parseSetup(decodeURIComponent(code));
  if (!setup) return <RemovedSetup />;
  const t = await getTranslations({ locale: 'en', namespace: 'site' });
  const td = await getTranslations({ locale: 'en', namespace: 'content.daylight' });
  const tf = await getTranslations({ locale: 'en', namespace: 'face' });
  const tt = await getTranslations({ locale: 'en', namespace: 'tool' });
  const { minutes, chime } = setup;
  const faceName = tf(`name.${setup.face}`);
  const hours = minutes / 60;
  const start =
    minutes === 0
      ? t('share.startOpen')
      : minutes < 60
        ? t('share.startMin', { n: minutes })
        : hours === 1
          ? t('share.startHour')
          : t('share.startHours', { n: hours });
  const length = minutes === 0 ? t('share.noEnd') : tt(`preset.p${String(minutes)}.sr`);
  const lead =
    minutes === 0
      ? t('share.leadOpen', { face: faceName })
      : td(chime ? 'share.leadChime' : 'share.leadQuiet', { length, face: faceName });
  const [before = '', after = ''] = tt('glance.face.ends', { time: '{time}' }).split('{time}');
  const inside: ReadonlyArray<[string, string]> = [
    [t('share.row.length'), length],
    [t('share.row.face'), faceName],
    [t('share.row.chime'), chime ? t('share.chimeOn') : t('share.chimeOff')],
  ];
  const never = [td('share.sender'), td('share.history'), td('share.device')];
  return (
    <div className="at-page bg-sheet">
      <Opening light={{ p: 0.42, slat: 0.2 }}>
        <div className="grid items-center gap-10 py-6 pb-12 min-[1000px]:grid-cols-[minmax(0,1fr)_auto] min-[1000px]:gap-18">
          <div className="grid max-w-[640px] gap-6">
            <div>
              <h1 className="m-0 max-w-[20ch] type-title">{t('share.h1')}</h1>
              <p className="m-0 mt-4 at-lead">{lead}</p>
            </div>
            <div className="flex w-full flex-wrap gap-3">
              <StartLink href={setupToolHref(setup, true)} label={start} />
              <Button asChild variant="secondary" size="lg" className={START}>
                <a href={setupToolHref(setup, false)}>
                  <SlidersHorizontal className="size-5" strokeWidth={1.75} aria-hidden="true" />
                  {t('share.change')}
                </a>
              </Button>
            </div>
            <p className="m-0 type-body">
              <b className="font-semibold">
                {minutes > 0 ? (
                  <>
                    {before}
                    <EndsAt
                      minutes={minutes}
                      locale="en"
                      tomorrow={tt('when.tomorrow', { time: '{time}' })}
                      fallback="…"
                    />
                    {after}
                  </>
                ) : (
                  td('runs')
                )}
              </b>
              <span className="text-ink-2"> · {t('share.install')}</span>
            </p>
          </div>
          <div className="flex justify-center">
            <SiteFace
              face={setup.face}
              size={500}
              tabletSize={420}
              phoneSize={320}
              total={minutes * 60 || 3600}
              indef={minutes === 0}
            />
          </div>
        </div>
      </Opening>
      <section
        id="s-contains"
        aria-labelledby="s-contains-h"
        className={cn(WRAP, 'scroll-mt-6 py-12 min-[900px]:py-16')}
      >
        <h2 id="s-contains-h" className="m-0 mb-4 type-heading">
          {t('share.contains')}
        </h2>
        <div className="grid gap-10 min-[900px]:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] min-[900px]:gap-24">
          <div>
            <h3 className="m-0 mb-2.5 type-subhead">{td('share.in')}</h3>
            <dl className="m-0">
              {inside.map(([name, value]) => (
                <div
                  key={name}
                  className="grid grid-cols-[minmax(96px,132px)_minmax(0,1fr)] gap-3 border-t border-line py-3 type-body"
                >
                  <dt className="font-semibold">{name}</dt>
                  <dd className="m-0">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <h3 className="m-0 mb-2.5 type-subhead">{td('share.never')}</h3>
            <ul role="list" className="m-0 list-none p-0">
              {never.map((item) => (
                <li key={item} className="flex items-start gap-3 border-t border-line py-3 type-body">
                  <X className="mt-0.5 size-5 flex-none" strokeWidth={1.75} aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="m-0 mt-8 max-w-[62ch] type-body">{t('share.installBody')}</p>
      </section>
    </div>
  );
}
