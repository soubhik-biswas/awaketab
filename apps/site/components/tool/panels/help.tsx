'use client';

import { useEffect, useState } from 'react';
import { ExternalLink, Lock, Play, RotateCw, Video, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { localePath } from '@/i18n/locales';
import slugsJson from '@/i18n/slugs.json';
import { ROUTES, SITE } from '@/lib/routes';
import type { TToolLang } from '@/lib/tool/strings';
import type { TBlockReason } from '@/lib/tool/ui';
import { isAwake } from '@/lib/wake';
import { useGlance, useTickValue } from '../context';
import { GoRow, LIST, PanelHeading, usePanelText } from './rows';
import { PanelFoot } from './shell';

const STEPS: Record<TBlockReason, readonly string[]> = {
  battery: ['plug', 'video', 'timeout'],
  unknown: ['plug', 'video', 'timeout'],
  insecure: ['open', 'video'],
  policy: ['open', 'video'],
};

// The check itself takes a few milliseconds; the word stays long enough to be read.
const CHECK_MS = 900;
const RECHECK_MS = 15_000;
const FOOT_BTN = 'h-auto min-h-14 w-full px-3 py-2 leading-[1.15] whitespace-normal';

type TSlugs = Partial<Record<string, Partial<Record<string, Partial<Record<string, string>>>>>>;

function limitsPath(lang: TToolLang): string {
  const slug = (slugsJson as TSlugs).learn?.['honest-limits']?.[lang] ?? 'honest-limits';
  return localePath(lang, `${ROUTES.learn}/${slug}`);
}

function Why({ title, desc }: { title: string; desc: string }) {
  return (
    <>
      <h3 className="m-0 my-2 type-heading">{title}</h3>
      <p className="m-0">{desc}</p>
    </>
  );
}

function Blocked() {
  const g = useGlance();
  const p = usePanelText();
  const { reason, checkedAt } = g;
  const { checkAgain } = g.a;
  const minute = useTickValue((tick) => Math.floor(tick.now / 60_000)) * 60_000;
  const [checking, setChecking] = useState(false);
  useEffect(() => {
    if (!checking) return;
    const id = setTimeout(() => {
      setChecking(false);
    }, CHECK_MS);
    return () => {
      clearTimeout(id);
    };
  }, [checking]);
  // While this panel is open the browser is asked again by itself, so plugging in is enough.
  useEffect(() => {
    if (reason !== 'battery' && reason !== 'unknown') return;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') checkAgain();
    }, RECHECK_MS);
    return () => {
      clearInterval(id);
    };
  }, [reason, checkAgain]);
  const home = `${SITE}${localePath(g.lang, '/')}`;
  const own = reason === 'insecure' || reason === 'policy' ? reason : null;
  const OwnIcon: LucideIcon = own === 'insecure' ? Lock : ExternalLink;
  return (
    <>
      <Why title={p(`help.${reason}.h`)} desc={p(`help.${reason}.d`)} />
      <div className="my-2 flex min-h-11 flex-wrap items-center justify-between gap-x-3">
        <span role="status" className="type-small text-ink-2">
          {checking ? p('help.checking') : p('help.checked', { time: g.time(checkedAt ?? minute) })}
        </span>
        <Button
          variant="ghost"
          loading={checking}
          onClick={() => {
            if (checking) return;
            setChecking(true);
            checkAgain();
          }}
        >
          <RotateCw className="size-5" strokeWidth={1.75} aria-hidden="true" />
          {g.t('help.again')}
        </Button>
      </div>
      <ol className="m-0 list-none divide-y divide-line border-t border-line p-0">
        {STEPS[reason].map((step, i) => {
          const at = step === 'open' ? `help.${reason}.open` : step === 'plug' ? `help.${reason}.plug` : `help.${step}`;
          return (
            <li key={step} className="flex gap-3 py-4">
              <span aria-hidden="true" className="w-7 flex-none type-heading leading-[1.1] font-medium text-ink-2">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <h4 className="m-0 type-subhead">{p(`${at}.t`)}</h4>
                <p className="m-0 type-small text-ink-2">{p(`${at}.d`)}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <PanelFoot>
        {own ? (
          <Button size="md" asChild className={FOOT_BTN}>
            <a href={home} {...(own === 'policy' ? { target: '_blank', rel: 'noopener' } : {})}>
              <OwnIcon className="size-5" strokeWidth={1.75} aria-hidden="true" />
              {p(`help.${own}.btn`)}
              {own === 'policy' ? <span className="sr-only">{p('newTab')}</span> : null}
            </a>
          </Button>
        ) : null}
        <Button
          variant={own ? 'secondary' : 'default'}
          size="md"
          className={FOOT_BTN}
          onClick={() => {
            g.a.useFallback();
          }}
        >
          {own ? null : <Video className="size-5" strokeWidth={1.75} aria-hidden="true" />}
          {g.t('help.video')}
        </Button>
      </PanelFoot>
    </>
  );
}

function Facts() {
  const g = useGlance();
  const p = usePanelText();
  const ends = useTickValue((tick) => (tick.snap.endsAt === null ? '' : g.until(tick.snap.endsAt + g.offset)));
  const since = g.time((g.startedAt ?? Date.now()) + g.offset);
  const rows: Array<[string, string]> = [
    ['browser', p(g.st === 'fallback' ? 'help.facts.video' : 'help.facts.lock', { time: since })],
    ['tab', p('help.facts.front')],
    ['page', p(window.isSecureContext ? 'help.facts.secure' : 'help.facts.plain')],
    ['ends', ends ? p('help.facts.at', { time: ends }) : p('help.facts.open')],
  ];
  return (
    <dl className="m-0 mt-4 divide-y divide-line">
      {rows.map(([key, value]) => (
        <div key={key} className="flex min-h-[52px] items-center gap-4 py-2 leading-[1.35]">
          <dt className="w-24 flex-none font-semibold [overflow-wrap:anywhere]">{p(`help.facts.${key}`)}</dt>
          <dd className="m-0 min-w-0 flex-1">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Fine() {
  const g = useGlance();
  const { st } = g;
  const p = usePanelText();
  const minute = useTickValue((tick) => Math.floor(tick.now / 60_000)) * 60_000;
  if (st === 'needsyou' || st === 'unsupported') {
    return (
      <>
        <Why title={p(`help.${st}.h`)} desc={p(`help.${st}.d`)} />
        <PanelFoot
          primary={
            st === 'needsyou'
              ? {
                  label: g.t('dock.resume'),
                  icon: Play,
                  main: true,
                  go: () => {
                    g.a.resume();
                    g.a.close();
                  },
                }
              : {
                  label: g.t('help.video'),
                  icon: Video,
                  main: true,
                  go: () => {
                    g.a.useFallback();
                  },
                }
          }
        />
      </>
    );
  }
  const awake = isAwake(st);
  const desc = awake
    ? p('help.ok.awake', { time: g.time(minute) })
    : p(st === 'paused' ? 'help.ok.paused' : 'help.ok.rest');
  return (
    <>
      <Why title={g.t('help.ok.h')} desc={desc} />
      {awake ? <Facts /> : null}
    </>
  );
}

export function HelpPanel() {
  const g = useGlance();
  const p = usePanelText();
  if (g.st === 'blocked') return <Blocked />;
  return (
    <>
      <Fine />
      <PanelHeading>{p('help.dark')}</PanelHeading>
      <div className={LIST}>
        <GoRow title={p('help.device')} desc={p('help.deviceD')} href={localePath(g.lang, ROUTES.devices)} />
        <GoRow title={p('help.limits')} desc={p('help.limitsD')} href={limitsPath(g.lang)} />
        <GoRow
          title={g.t('settings.feedback')}
          desc={p('help.tell')}
          go={() => {
            g.a.feedback();
          }}
        />
      </div>
    </>
  );
}
