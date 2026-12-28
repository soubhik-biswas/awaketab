import { describe, expect, it } from 'vitest';
import type { TWakeState } from '@/lib/wake';
import { CALM_STEP_SEC, deviceFor, lightFor, roomFor, STEP_SEC, stepped } from './fit';
import { TAB_BAR_H } from './layout';

describe('the layout tier', () => {
  it.each([
    [320, 'phone'],
    [599, 'phone'],
    [600, 'tabletP'],
    [899, 'tabletP'],
    [900, 'tabletL'],
    [1199, 'tabletL'],
    [1200, 'desktop'],
    [1920, 'desktop'],
  ])('%i px is %s', (w, device) => {
    expect(deviceFor(w)).toBe(device);
  });
});

describe('the room an open panel leaves', () => {
  it('takes nothing while no panel is open', () => {
    expect(roomFor('none', 1440, 900)).toEqual({ end: 0, bottom: 0 });
  });

  it('is beside the clock from 600 px, with the panel’s own margin', () => {
    expect(roomFor('settings', 1440, 900)).toEqual({ end: 492, bottom: 0 });
    expect(roomFor('faces', 1440, 900)).toEqual({ end: 812, bottom: 0 });
    expect(roomFor('settings', 834, 1194)).toEqual({ end: 420, bottom: 0 });
  });

  it('is under the clock on a phone, and the clock keeps a part of the screen', () => {
    const { end, bottom } = roomFor('settings', 390, 844);
    expect(end).toBe(0);
    expect(844 - TAB_BAR_H - bottom).toBeGreaterThan(200);
  });
});

describe('the light', () => {
  const states: TWakeState[] = [
    'idle',
    'starting',
    'running',
    'fallback',
    'paused',
    'needsyou',
    'blocked',
    'unsupported',
    'ended',
  ];

  it('opens the blinds only once the browser has confirmed', () => {
    expect(lightFor('idle', 0).slat).toBeLessThan(lightFor('starting', 0).slat);
    expect(lightFor('starting', 0).slat).toBeLessThan(1);
    expect(lightFor('starting', 0).p).toBe(lightFor('idle', 0).p);
    expect(lightFor('running', 0)).toEqual({ p: 0, slat: 1, glow: 0.93 });
  });

  it('is gone while the screen is not kept awake', () => {
    expect(lightFor('blocked', 0.4).glow).toBe(0);
    expect(lightFor('unsupported', 0).glow).toBe(0);
    expect(lightFor('needsyou', 0.4).glow).toBeLessThan(lightFor('running', 0.4).glow);
  });

  it('never leaves the wall', () => {
    for (const st of states)
      for (const passed of [-1, 0, 0.5, 1, 2]) {
        const { p } = lightFor(st, passed);
        expect(p).toBeGreaterThanOrEqual(0);
        expect(p).toBeLessThanOrEqual(1);
      }
  });

  it('moves in steps', () => {
    expect(stepped(29, 3600, STEP_SEC)).toBe(0);
    expect(stepped(30, 3600, STEP_SEC)).toBe(30 / 3600);
    expect(stepped(59, 3600, CALM_STEP_SEC)).toBe(0);
    expect(stepped(3600, 3600, STEP_SEC)).toBe(1);
    expect(stepped(10, 0, STEP_SEC)).toBe(0);
  });
});
