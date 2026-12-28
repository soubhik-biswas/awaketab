import { LOCALE_META, type TLocale } from '@/i18n/locales';

export type TProPlan = 'yearly' | 'monthly';

// The yearly price is the product's real one; monthly has no product price yet, so it cannot be chosen.
const PLAN_PRICES: Record<TProPlan, number | null> = { yearly: 12, monthly: null };

export const MAX_DEVICES = 5;
export const TRIAL_DAYS = 14;
const DAY_MS = 86_400_000;

export function hasPrice(plan: TProPlan): boolean {
  return PLAN_PRICES[plan] !== null;
}

export function priceLabel(plan: TProPlan): string {
  const amount = PLAN_PRICES[plan];
  return amount === null ? '–' : `$${String(amount)}`;
}

// A plan without a price is never sold, whatever the address asks for.
export function planOf(raw: string | null | undefined): TProPlan {
  return raw === 'monthly' && hasPrice('monthly') ? 'monthly' : 'yearly';
}

export function trialEnd(now: number): number {
  return now + TRIAL_DAYS * DAY_MS;
}

// A first period this short is the free trial; a paid one lasts a month or a year.
export function isTrialPeriod(end: number, now: number): boolean {
  return end - now <= (TRIAL_DAYS + 1) * DAY_MS;
}

// "31 October 2026", in each language's own order.
export function planDate(ms: number, locale: TLocale = 'en', timeZone?: string): string {
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : LOCALE_META[locale].htmlLang, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    ...(timeZone ? { timeZone } : {}),
  }).format(ms);
}

const POLAR_PORTAL = {
  sandbox: 'https://sandbox.polar.sh/awaketab/portal',
  production: 'https://polar.sh/awaketab/portal',
} as const;

// The payment provider's own portal holds receipts, the card on file, plan changes and cancelling.
export function portalUrl(): string {
  return process.env.NEXT_PUBLIC_POLAR_SERVER === 'sandbox' ? POLAR_PORTAL.sandbox : POLAR_PORTAL.production;
}
