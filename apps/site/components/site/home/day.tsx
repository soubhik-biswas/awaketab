import { Play } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Sign } from '@/components/daylight/sign';
import { WindowLight } from '@/components/daylight/window-light';
import type { TFaceId } from '@/components/face/model';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import type { TLocale } from '@/i18n/locales';
import { clockText, localeDial } from '@/lib/clock-format';
import { PRO_ENABLED } from '@/lib/features';
import { panelHref, startHref } from '@/lib/routes';
import type { TVibe } from '@/lib/tool/settings';
import type { TWakeState } from '@/lib/wake';
import { Chapter } from './chapter';
import { DayFace } from './day-face';
import { Night } from './night';

interface IPart {
  locale: TLocale;
}

const LEFT_SEC = 2292;
const textLink = 'inline-flex min-h-11 items-center font-medium text-ink underline underline-offset-4';

const at = (locale: TLocale, sec: number) =>
  clockText(Math.floor(sec / 3600) % 24, Math.floor(sec / 60) % 60, locale, localeDial(locale));

// The words inside a clock that is counting down. English keeps the face's own.
async function faceWords(locale: TLocale, now: number): Promise<{ top?: string; end?: string }> {
  if (locale === 'en') return {};
  const t = await getTranslations({ locale, namespace: 'tool.glance' });
  return { top: t('face.left'), end: t('pill.awake', { time: at(locale, now + LEFT_SEC) }) };
}

const STEPS = ['1', '2', '3'] as const;

export async function Report({ locale }: IPart) {
  const t = await getTranslations({ locale, namespace: 'site.daylight.day.report' });
  return (
    <Chapter
      id="report"
      hour={8}
      minute={10}
      locale={locale}
      h={t('h')}
      intro={<p className="m-0 type-lead">{t('p')}</p>}
    >
      <ol className="site-steps">
        {STEPS.map((n) => (
          <li key={n} data-now={n === '2' ? '' : undefined}>
            <b className="type-subhead">{t(`${n}.t`)}</b>
            <p className="m-0 max-w-[34ch]">{t(`${n}.d`)}</p>
          </li>
        ))}
      </ol>
    </Chapter>
  );
}

const STATES: readonly TWakeState[] = [
  'running',
  'fallback',
  'starting',
  'idle',
  'paused',
  'needsyou',
  'blocked',
  'unsupported',
  'ended',
];

export async function Lecture({ locale }: IPart) {
  const t = await getTranslations({ locale, namespace: 'site.daylight.day.lecture' });
  const tg = await getTranslations({ locale, namespace: 'tool.glance' });
  const time = clockText(11, 30, locale, localeDial(locale));
  const words: Record<TWakeState, string> = {
    running: tg('pill.awake', { time }),
    fallback: tg('pill.fallback', { time }),
    starting: tg('pill.starting'),
    idle: tg('pill.idle'),
    paused: tg('pill.paused', { dur: `38 ${tg('unit.min')}` }),
    needsyou: tg('pill.needsyou'),
    blocked: tg('pill.blocked', { reason: tg('reason.unknown') }),
    unsupported: tg('pill.unsupported'),
    ended: tg('pill.ended', { time }),
  };
  return (
    <Chapter
      id="lecture"
      hour={10}
      minute={5}
      locale={locale}
      h={t('h')}
      intro={<p className="m-0 max-w-[60ch]">{t('p')}</p>}
    >
      <ul className="m-0 grid list-none grid-cols-1 gap-x-8 p-0 min-[600px]:grid-cols-2 min-[900px]:grid-cols-3">
        {STATES.map((state) => (
          <li
            key={state}
            className="grid grid-cols-[32px_minmax(0,1fr)] gap-x-4 border-t border-edge py-3 [--hole:var(--wall-hi)]"
          >
            <Sign state={state} className="row-span-2 mt-1 size-8" />
            <b className="type-subhead">{words[state]}</b>
            <span className="type-small">{t(state)}</span>
          </li>
        ))}
      </ul>
    </Chapter>
  );
}

// Each clock with the share of the row it takes.
const WALL: ReadonlyArray<readonly [face: TFaceId, wide: boolean]> = [
  ['analog', true],
  ['nixie', false],
  ['halo', false],
  ['board', false],
  ['eclipse', true],
  ['words', false],
  ['pilot', false],
  ['hourglass', false],
];

export async function Wall({ locale }: IPart) {
  const t = await getTranslations({ locale, namespace: 'site.daylight.day.wall' });
  const tf = await getTranslations({ locale, namespace: 'face.name' });
  const now = 14 * 3600;
  const words = await faceWords(locale, now);
  return (
    <Chapter
      id="wall"
      hour={14}
      minute={0}
      locale={locale}
      h={t('h')}
      intro={
        <>
          <p className="m-0 max-w-[60ch]">{t('p')}</p>
          <p className="m-0">
            <a href={panelHref('faces', locale)} className={textLink}>
              {t('all')}
            </a>
          </p>
        </>
      }
    >
      <ul className="site-wall">
        {WALL.map(([face, wide]) => (
          <li key={face} data-wide={wide ? '' : undefined}>
            <DayFace face={face} now={now} remain={LEFT_SEC} fmt={localeDial(locale)} {...words} />
            <span className="type-small font-semibold">{tf(face)}</span>
          </li>
        ))}
      </ul>
    </Chapter>
  );
}

const MOODS: readonly TVibe[] = ['aurora', 'night', 'rain', 'sunset', 'lava', 'calm'];

export async function Bread({ locale }: IPart) {
  const t = await getTranslations({ locale, namespace: 'site.daylight.day.bread' });
  const tv = await getTranslations({ locale, namespace: 'site.story.vibes.items' });
  const now = 18 * 3600 + 15 * 60;
  const words = await faceWords(locale, now);
  return (
    <Chapter
      id="bread"
      hour={18}
      minute={15}
      locale={locale}
      h={t('h')}
      intro={<p className="m-0 type-lead">{t('p')}</p>}
    >
      <DayFace
        face="bold"
        now={now}
        remain={LEFT_SEC}
        fmt={localeDial(locale)}
        className="mx-auto max-w-[720px]"
        {...words}
      />
      <p className="m-0 mt-4 mb-6 max-w-[44ch] min-[900px]:mt-8">
        <b className="font-semibold">{t('mood')}</b> {t('moods')}
      </p>
      <ul className="site-panes">
        {MOODS.map((mood) => (
          <li key={mood}>
            <span className="site-pane">
              <WindowLight p={0.3} glow={1} className={`vibe-${mood}`} />
            </span>
            <b className="mt-3 font-semibold">{tv(`${mood}.name`)}</b>
            <span className="hidden type-small text-ink-2 min-[600px]:block">{tv(`${mood}.line`)}</span>
          </li>
        ))}
      </ul>
    </Chapter>
  );
}

const QUESTIONS = ['1', '2', '3', '4', '5'] as const;

export async function Answers({ locale }: IPart) {
  const t = await getTranslations({ locale, namespace: 'site.story.faq' });
  const td = await getTranslations({ locale, namespace: 'site.daylight.day.answers' });
  return (
    <Chapter
      id="answers"
      hour={20}
      minute={30}
      locale={locale}
      h={t('h')}
      intro={
        <p className="m-0 max-w-[60ch]">
          {td.rich('more', {
            link: (chunks) => (
              <a href={panelHref('feedback', locale)} className="font-medium text-ink underline underline-offset-4">
                {chunks}
              </a>
            ),
          })}
        </p>
      }
      aside={
        <Accordion type="single" collapsible defaultValue="1" className="min-w-0">
          {QUESTIONS.map((n) => (
            <AccordionItem key={n} value={n} className="border-edge">
              <AccordionTrigger>{t(`${n}.q`)}</AccordionTrigger>
              <AccordionContent>{t(n === '4' && !PRO_ENABLED ? '4.aFree' : `${n}.a`)}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      }
    />
  );
}

export async function Job({ locale }: IPart) {
  const t = await getTranslations({ locale, namespace: 'site.daylight.day.job' });
  const ts = await getTranslations({ locale, namespace: 'site.story.cta' });
  const tg = await getTranslations({ locale, namespace: 'tool.glance.set' });
  const tf = await getTranslations({ locale, namespace: 'face.t' });
  const words = locale === 'en' ? {} : { top: tf('top.awakeFor'), end: tf('end.indef') };
  return (
    <Night>
      <Chapter
        id="job"
        hour={23}
        minute={0}
        locale={locale}
        h={t('h')}
        className="pointer-events-auto min-[900px]:pb-24"
        intro={
          <>
            <p className="m-0 type-lead">{t('p')}</p>
            <div className="mt-2 grid justify-items-start gap-3">
              <Button asChild size="lg" className="w-full text-balance whitespace-normal min-[600px]:w-auto">
                <a href={startHref('pinf', 'standard', locale)}>
                  <Play className="fill-current" aria-hidden="true" />
                  {tg('cta', { len: tg('noEnd') })}
                </a>
              </Button>
              <p className="m-0 type-small">{ts('lead')}</p>
            </div>
          </>
        }
        aside={
          <DayFace
            face="moon"
            now={23 * 3600}
            remain={1308}
            indef
            night
            fmt={localeDial(locale)}
            className="mx-auto max-w-[520px]"
            {...words}
          />
        }
      />
    </Night>
  );
}
