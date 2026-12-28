import { describe, expect, it } from 'vitest';
import { nextLength } from './keys';

const NOW = new Date(2026, 8, 26, 11, 26, 20).getTime();

describe('the arrow keys before a session', () => {
  it('move the end by five minutes', () => {
    expect(nextLength('ArrowLeft', 3600, null, NOW)).toBe(3300);
    expect(nextLength('ArrowRight', 3600, null, NOW)).toBe(3900);
  });

  it('go to whole steps of five from any other length', () => {
    expect(nextLength('ArrowLeft', 1020, null, NOW)).toBe(900);
    expect(nextLength('ArrowRight', 1020, null, NOW)).toBe(1200);
  });

  it('start from a typed end time', () => {
    const until = new Date(2026, 8, 26, 11, 56).getTime();
    expect(nextLength('ArrowRight', 3600, until, NOW)).toBe(2100);
  });

  it('keep no end where it is when moving right', () => {
    expect(nextLength('ArrowRight', 0, null, NOW)).toBe(0);
    expect(nextLength('ArrowLeft', 0, null, NOW)).toBeGreaterThan(0);
  });

  it('leave every other key alone', () => {
    expect(nextLength('Home', 3600, null, NOW)).toBeUndefined();
    expect(nextLength('f', 3600, null, NOW)).toBeUndefined();
  });
});
