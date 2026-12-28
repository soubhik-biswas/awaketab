import type { ReactNode } from 'react';
import { fullDate } from '@/lib/dates';
import { panelHref, SITE } from '@/lib/routes';
import { articleSchema } from '@/lib/seo';
import { cn } from '@/lib/utils';
import { WRAP } from './article/frame';
import { JsonLd } from './json-ld';
import { Opening } from './page-hero';
import { Page } from './page-parts';

export interface ILegalSection {
  id: string;
  title: string;
  summary: string;
  body: ReactNode;
}

export const legalLink = 'at-link';

// Privacy and terms: the dates, a list of contents, then each section with its one-line summary first. The wording is
// approved legal text, so this file only sets it.
export function LegalPage({
  crumb,
  h1,
  lead,
  description,
  path,
  updated,
  effective,
  sections,
  other,
}: {
  crumb: string;
  h1: string;
  lead: string;
  description: string;
  path: string;
  updated: string;
  effective: string;
  sections: readonly ILegalSection[];
  other: readonly [label: string, href: string];
}) {
  const canonical = `${SITE}${path}`;
  return (
    <>
      <JsonLd
        schema={articleSchema({
          canonical,
          title: h1,
          description,
          locale: 'en',
          published: effective,
          updated,
          breadcrumbs: [
            { name: 'AwakeTab', url: SITE },
            { name: crumb, url: canonical },
          ],
        })}
      />
      <Page>
        <Opening>
          <div className="max-w-[820px] pt-2 pb-10">
            <h1 className="m-0 type-title">{h1}</h1>
            <p className="m-0 mt-4.5 at-lead">{lead}</p>
            <p className="m-0 mt-4 flex flex-wrap gap-x-5 gap-y-1 type-small text-ink-2">
              <span>
                Last updated <time dateTime={updated}>{fullDate(updated)}</time>
              </span>
              <span>
                Effective <time dateTime={effective}>{fullDate(effective)}</time>
              </span>
            </p>
          </div>
        </Opening>
        <div
          className={cn(
            'grid gap-8 pt-12 pb-10 min-[1000px]:grid-cols-[260px_minmax(0,760px)] min-[1000px]:gap-10',
            WRAP,
          )}
        >
          <nav aria-label="On this page" className="min-[1000px]:sticky min-[1000px]:top-6 min-[1000px]:self-start">
            <h2 className="m-0 mb-1.5 text-[17px] leading-normal font-bold">On this page</h2>
            <ul
              role="list"
              className="m-0 grid list-none grid-cols-2 gap-x-5 p-0 min-[600px]:grid-cols-3 min-[1000px]:grid-cols-1"
            >
              {sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="flex min-h-11 items-center py-1 leading-[1.3] text-ink no-underline underline-offset-4 hover:underline"
                  >
                    {section.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <article className="grid min-w-0 gap-12">
            {sections.map((section) => (
              <section key={section.id} id={section.id} aria-labelledby={`${section.id}-h`} className="scroll-mt-6">
                <h2 id={`${section.id}-h`} className="m-0 mb-4 type-heading text-balance">
                  {section.title}
                </h2>
                <p className="m-0 mb-4 max-w-[62ch] type-subhead leading-normal font-medium">
                  <strong className="font-bold">In short: </strong>
                  {section.summary}
                </p>
                <div className="grid at-prose grid-cols-1 gap-4">{section.body}</div>
              </section>
            ))}
            <p className="m-0 border-t border-line pt-6">
              Questions:{' '}
              <a href={panelHref('feedback')} className="at-link">
                Settings → Send feedback
              </a>{' '}
              ·{' '}
              <a href={other[1]} className="at-link">
                {other[0]}
              </a>
            </p>
          </article>
        </div>
      </Page>
    </>
  );
}
