import { describe, expect, it } from 'vitest';
import { hasPrice, isTrialPeriod, planDate, planOf, priceLabel, trialEnd } from './plans';

describe('Pro plans', () => {
  it('shows the real yearly price and keeps the unset monthly price a dash', () => {
    expect(priceLabel('yearly')).toBe('$12');
    expect(priceLabel('monthly')).toBe('–');
    expect(hasPrice('monthly')).toBe(false);
  });

  it('never picks a plan that has no price', () => {
    expect(planOf('monthly')).toBe('yearly');
    expect(planOf('lifetime')).toBe('yearly');
    expect(planOf(null)).toBe('yearly');
  });

  it('writes the date with its month and year', () => {
    expect(planDate(Date.parse('2026-10-31T12:00:00Z'), 'en', 'UTC')).toBe('31 October 2026');
  });

  it('tells a trial from a paid period', () => {
    const now = Date.parse('2026-09-26T12:00:00Z');
    expect(planDate(trialEnd(now), 'en', 'UTC')).toBe('10 October 2026');
    expect(isTrialPeriod(trialEnd(now), now)).toBe(true);
    expect(isTrialPeriod(now + 30 * 86_400_000, now)).toBe(false);
  });
});
