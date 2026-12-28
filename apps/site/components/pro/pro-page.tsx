import { Check, Minus, Plus } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import { localePath, type TLocale } from '@/i18n/locales';
import { MAX_DEVICES, priceLabel, TRIAL_DAYS } from '@/lib/pro/plans';
import { toolHref } from '@/lib/routes';
import { cn } from '@/lib/utils';
import { NoPrice } from './flow';
import { House } from './house';

const ADDS = ['setup', 'start', 'history', 'help'] as const;
const REASONS = ['one', 'copy', 'reach', 'work'] as const;
const BOTH = ['length', 'faces', 'sound', 'modes'] as const;
const SEVERAL = ['saved', 'start', 'export', 'help', 'account'] as const;
const QUESTIONS = ['cancel', 'pay', 'data', 'why'] as const;
const SECTION = 'py-14 min-[900px]:py-[88px]';
const SPLIT = 'grid gap-4 min-[900px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] min-[900px]:gap-8';
const BTNS = 'flex flex-wrap items-center gap-3 max-[599px]:[&>*]:w-full';
const CELL = 'py-3 pe-3 text-start align-top wrap-break-word';

// The Pro page: who it is for, what it adds, when it is not needed, what stays free, the price and the questions.
export async function ProPage({ locale = 'en' }: { locale?: TLocale }) {
  const t = await getTranslations({ locale, namespace: 'proflow.daylight.page' });
  const price = priceLabel('yearly');
  const checkout = localePath(locale, '/pro/checkout');
  const buy = t('try', { days: TRIAL_DAYS });
  return (
    <div className="flex flex-col bg-sheet text-ink">
      <div className="-mt-(--site-head) bg-linear-to-b from-wall to-wall-hi pt-(--site-head) [--hole:var(--wall)]">
        <div className="site-wrap">
          <div className="grid gap-5 pt-4 pb-8 min-[900px]:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] min-[900px]:items-end min-[900px]:gap-[72px] min-[900px]:pb-12">
            <h1 className="m-0 text-[40px] leading-[1.04] font-medium tracking-[-0.035em] text-balance min-[600px]:text-[60px] min-[900px]:text-[clamp(44px,5.84vw,84px)] min-[900px]:leading-[.98]">
              {t('h1')}
            </h1>
            <div>
              <p className="m-0 text-[20px] leading-[1.42] font-medium tracking-[-0.01em] min-[600px]:text-[23px]">
                {t('lead')}
              </p>
              <div className={cn(BTNS, 'mt-6 mb-3')}>
                <Button asChild size="md">
                  <a href={checkout}>{buy}</a>
                </Button>
                <Button asChild variant="ghost">
                  <a href={toolHref(locale)}>{t('free')}</a>
                </Button>
              </div>
              <p className="m-0 type-small">{t('then', { price })}</p>
            </div>
          </div>
          <House />
        </div>
      </div>

      <section aria-labelledby="pro-adds" className={cn('site-wrap', SECTION)}>
        <h2 id="pro-adds" className="m-0 type-title">
          {t('adds.h')}
        </h2>
        <dl className="m-0 mt-8">
          {ADDS.map((key) => (
            <div
              key={key}
              className="grid gap-2 border-t border-line py-6 min-[900px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] min-[900px]:items-baseline min-[900px]:gap-8 min-[900px]:py-7"
            >
              <dt className="type-lead leading-tight font-semibold">{t(`adds.${key}.h`)}</dt>
              <dd className="m-0 max-w-[58ch]">{t(`adds.${key}.d`, { max: MAX_DEVICES })}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="pro-need" className="bg-wall-hi dark:bg-well">
        <div className={cn('site-wrap', SECTION, SPLIT)}>
          <h2 id="pro-need" className="m-0 type-title">
            {t('need.h')}
          </h2>
          <div>
            <p className="m-0 type-lead">{t('need.lead')}</p>
            <ul className="m-0 mt-6 list-none p-0">
              {REASONS.map((key) => (
                <li key={key} className="max-w-[68ch] border-t border-edge py-4">
                  <b className="font-bold">{t(`need.${key}.h`)}</b> {t(`need.${key}.d`)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="pro-free" className={cn('site-wrap', SECTION)}>
        <h2 id="pro-free" className="m-0 type-title">
          {t('table.h')}
        </h2>
        <p className="m-0 mt-3 mb-6 max-w-[62ch]">{t('table.lead')}</p>
        <table className="w-full table-fixed border-collapse type-small min-[900px]:text-[17px]">
          <thead>
            <tr className="border-b-2 border-ink">
              <td className={CELL} />
              <th scope="col" className={cn(CELL, 'font-semibold')}>
                {t('table.free')}
              </th>
              <th scope="col" className={cn(CELL, 'font-semibold')}>
                {t('table.pro')}
              </th>
            </tr>
          </thead>
          <tbody>
            {BOTH.map((key) => (
              <tr key={key} className="border-b border-line">
                <th scope="row" className={cn(CELL, 'font-semibold')}>
                  {t(`table.${key}`)}
                </th>
                {['free', 'pro'].map((column) => (
                  <td key={column} className={CELL}>
                    <span className="inline-flex items-center gap-2">
                      <Check className="size-[18px] flex-none" strokeWidth={2.5} aria-hidden="true" />
                      {t('table.yes')}
                    </span>
                  </td>
                ))}
              </tr>
            ))}
            {SEVERAL.map((key) => (
              <tr key={key} className="border-b border-line">
                <th scope="row" className={cn(CELL, 'font-semibold')}>
                  {t(`table.${key}._`)}
                </th>
                <td className={cn(CELL, 'text-ink-2')}>{t(`table.${key}.free`)}</td>
                <td className={CELL}>{t(`table.${key}.pro`, { max: MAX_DEVICES })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-labelledby="pro-price" className="border-y border-line">
        <div className={cn('site-wrap', SPLIT, 'gap-6 py-10 min-[900px]:items-end min-[900px]:py-16')}>
          <div>
            <h2
              id="pro-price"
              className="m-0 mb-3 text-[56px] leading-none font-medium tracking-[-0.035em] min-[600px]:text-[72px] min-[900px]:text-[clamp(44px,5.84vw,84px)]"
            >
              {t('price.h', { price })}
            </h2>
            <p className="m-0 type-lead">{t('price.lead', { days: TRIAL_DAYS })}</p>
          </div>
          <div>
            <div className={BTNS}>
              <Button asChild size="lg">
                <a href={checkout}>{buy}</a>
              </Button>
            </div>
            <p className="m-0 mt-3 type-small">
              {t('price.monthly')} <NoPrice />. {t('price.notSet')}
            </p>
          </div>
        </div>
      </section>

      <section id="billing" aria-labelledby="pro-questions" className={cn('site-wrap', SECTION, SPLIT)}>
        <h2 id="pro-questions" className="m-0 type-title">
          {t('faq.h')}
        </h2>
        <div className="border-b border-line">
          {QUESTIONS.map((key, i) => (
            <details key={key} open={i === 0} className="group border-t border-line">
              <summary className="flex min-h-[60px] cursor-pointer list-none items-center justify-between gap-4 py-3 type-subhead [&::-webkit-details-marker]:hidden">
                {t(`faq.${key}.q`)}
                <Plus className="size-5 flex-none group-open:hidden" strokeWidth={1.75} aria-hidden="true" />
                <Minus className="hidden size-5 flex-none group-open:block" strokeWidth={1.75} aria-hidden="true" />
              </summary>
              <p className="m-0 max-w-[62ch] pb-5">{t(`faq.${key}.a`)}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
