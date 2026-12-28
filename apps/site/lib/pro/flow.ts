import type { TProPlan } from './plans';

export type TCheckoutStep = 'plans' | 'account' | 'pay';
export const CHECKOUT_STEPS: readonly TCheckoutStep[] = ['plans', 'account', 'pay'];
export const STEP_INDEX: Record<TCheckoutStep, number> = { plans: 0, account: 1, pay: 2 };

// Only the plan leaves for checkout; the server adds the signed-in account and picks the product.
export function checkoutUrl(plan: TProPlan): string {
  return `/api/checkout?${new URLSearchParams({ plan }).toString()}`;
}

const HANDOVER_KEY = 'at.v1.checkout';

// Set just before the page leaves for Polar, so coming back without paying can say so.
export function markHandover(): void {
  try {
    sessionStorage.setItem(HANDOVER_KEY, '1');
  } catch {
    // Without storage the pay step simply shows again.
  }
}

// True once after a hand-over; reading it clears it.
export function takeHandover(): boolean {
  try {
    const left = sessionStorage.getItem(HANDOVER_KEY) !== null;
    sessionStorage.removeItem(HANDOVER_KEY);
    return left;
  } catch {
    return false;
  }
}
