import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { WRAP } from '@/components/site/article/frame';
import { Callout } from '@/components/site/blocks';
import { UntilOpening, UntilTable } from '@/components/site/lists/until';
import { Button } from '@/components/ui/button';
import { englishOnly, pageMetadata, titleFor } from '@/lib/seo';
import { cn } from '@/lib/utils';

type TParams = Promise<{ locale: string; time: string }>;

const pad = (n: number) => String(n).padStart(2, '0');
const twelve = (h: number, m: number) => `${String(h % 12 || 12)}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`;

export const dynamicParams = false;

// Every /until/HH-MM exists in 5-minute steps, which keeps the set of pages small enough to build ahead.
export function generateStaticParams() {
  const out: Array<{ locale: string; time: string }> = [];
  for (let h = 0; h < 24; h += 1)
    for (let m = 0; m < 60; m += 5) out.push({ locale: 'en', time: `${pad(h)}-${pad(m)}` });
  return out;
}

function parse(time: string): [number, number] {
  const m = /^(\d{2})-(\d{2})$/u.exec(time);
  const h = Number(m?.[1]);
  const mm = Number(m?.[2]);
  if (!m || h > 23 || mm > 59 || mm % 5 !== 0) notFound();
  return [h, mm];
}

export async function generateMetadata({ params }: { params: TParams }): Promise<Metadata> {
  const { time } = await params;
  const [h, m] = parse(time);
  const t = await getTranslations({ locale: 'en', namespace: 'page' });
  return pageMetadata({
    title: titleFor(`Keep your screen awake until ${twelve(h, m)}`),
    description: t('until.description', { time: twelve(h, m) }),
    path: '/',
    noindex: true,
    og: { image: 'og-01', alt: 'AwakeTab clock showing 38:12 left' },
  });
}

// An until-time page: the tool counts down to this wall-clock time (noindex, canonical home, docs/00 §7).
export default async function Page({ params }: { params: TParams }) {
  await englishOnly(params);
  const { time } = await params;
  const [h, m] = parse(time);
  const here = twelve(h, m);
  const shift = (minutes: number): [number, number] => {
    const at = (h * 60 + m + minutes + 1440) % 1440;
    return [Math.floor(at / 60), at % 60];
  };
  const near = [-30, -15, 15, 30].map((minutes) => {
    const [hour, minute] = shift(minutes);
    return { href: `/until/${pad(hour)}-${pad(minute)}`, label: twelve(hour, minute) };
  });
  const [laterHour, laterMinute] = shift(15);
  return (
    <div className="at-page bg-sheet">
      <UntilOpening hour={h} minute={m} time={here} href={`/?until=${time}`} />
      <div
        className={cn(
          WRAP,
          'grid items-start gap-16 py-12 min-[900px]:grid-cols-[minmax(0,1fr)_340px] min-[900px]:gap-24 min-[900px]:py-16',
        )}
      >
        <section id="about" aria-labelledby="about-h" className="grid min-w-0 scroll-mt-6 gap-6">
          <div>
            <h2 id="about-h" className="m-0 mb-2 type-heading">
              Today or tomorrow?
            </h2>
            <p className="m-0 max-w-[62ch] type-body">
              Your device’s clock decides. The length is worked out when you press start, and the end time then stays
              fixed.
            </p>
          </div>
          <UntilTable hour={h} minute={m} time={here} />
          <p className="m-0 type-body">
            Need longer once it runs? +15 min moves the end to {twelve(laterHour, laterMinute)}.
          </p>
          <Callout id="s-limit" tone="info" title="For a long wait, plug in">
            The tab has to stay in front until {here}. A hidden tab, a closed lid or another app in front lets the
            screen sleep.
          </Callout>
        </section>
        <div className="grid gap-8">
          <nav id="times" aria-labelledby="times-h" className="scroll-mt-6">
            <h2 id="times-h" className="m-0 mb-3 type-subhead">
              Nearby times
            </h2>
            <ul role="list" className="m-0 grid list-none grid-cols-2 gap-3 p-0">
              {near.map((item) => (
                <li key={item.href}>
                  <Button asChild variant="secondary" className="w-full">
                    <a href={item.href} aria-label={`Keep awake until ${item.label}`}>
                      {item.label}
                    </a>
                  </Button>
                </li>
              ))}
            </ul>
          </nav>
          <section aria-labelledby="other-h">
            <h2 id="other-h" className="m-0 mb-2 type-subhead">
              Any other time
            </h2>
            <p className="m-0 mb-3 type-small">
              Write the time in the address, in 24-hour time and steps of five minutes. This one ends at 5:45 PM:
            </p>
            <p className="m-0 rounded-control bg-well px-4 py-3 font-mono text-[15px] font-medium wrap-anywhere">
              awaketab.com/until/<b className="font-bold">17-45</b>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
