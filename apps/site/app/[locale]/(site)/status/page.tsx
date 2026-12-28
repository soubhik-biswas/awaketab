import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Opening } from '@/components/site/page-hero';
import { Page, Section } from '@/components/site/page-parts';
import { systemMetadata } from '@/components/site/system-page';
import { PRO_ENABLED } from '@/lib/features';
import { ROUTES, toolHref } from '@/lib/routes';
import { englishOnly } from '@/lib/seo';
import { StatusCheck } from './status-check';

// Set NEXT_PUBLIC_MAINTENANCE_UNTIL ("2:00 PM") for the build that announces a window; without it the page never
// claims an outage that is not happening.
const until = process.env.NEXT_PUBLIC_MAINTENANCE_UNTIL?.trim() ?? '';
const down = until !== '';
// Sign-in and sync only exist with Pro, so the free build's copy leaves them out.
const FREE = PRO_ENABLED ? '' : 'Free';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations({ locale: 'en', namespace: 'site.sys.status' });
  return systemMetadata(t(down ? 'h1' : 'okH1'), t(`description${FREE}`), '/status');
}

export default async function StatusPage({ params }: { params: Promise<{ locale: string }> }) {
  await englishOnly(params);
  const t = await getTranslations({ locale: 'en', namespace: 'site' });
  const td = await getTranslations({ locale: 'en', namespace: 'page.daylight.status' });
  return (
    <Page>
      <Opening light={down ? { p: 0.74, slat: 0.5, glow: 0.8 } : { p: 0.05, glow: 0.93 }}>
        <StatusCheck
          openHref={toolHref()}
          labels={{
            h1: down ? td('downH1', { time: until }) : t('sys.status.okH1'),
            lead: td('downLead'),
            silentH1: td('silentH1'),
            offlineH1: td('offlineH1'),
            checked: td('checked', { time: '{time}' }),
            checking: td('checking'),
            now: td('now', { time: '{time}' }),
            end: down ? td('about', { time: until }) : null,
            timer: { name: td('timer.name'), note: td('timer.note') },
            site: {
              name: td('site.name'),
              note: td(down ? 'site.downNote' : 'site.note'),
              silentNote: td('site.silentNote'),
              offlineNote: td('site.offlineNote'),
            },
            working: td('working'),
            paused: td('paused'),
            silent: td('silent'),
            unknown: td('unknown'),
            open: t('cta._'),
            again: td('again'),
          }}
        />
      </Opening>
      <Section>
        <div className="grid gap-6 min-[600px]:grid-cols-2">
          {!down && (
            <div>
              <h2 className="m-0 mb-1 type-subhead">{td('planned.title')}</h2>
              <p className="m-0">{td('planned.none')}</p>
            </div>
          )}
          <div>
            <h2 className="m-0 mb-1 type-subhead">{td('help.title')}</h2>
            <p className="m-0">
              {td('help.body')}{' '}
              <a href={ROUTES.help} className="at-link">
                {t('sys.help')}
              </a>
            </p>
          </div>
        </div>
      </Section>
    </Page>
  );
}
