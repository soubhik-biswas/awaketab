import type { ISession } from '@awaketab/core';
import { describe, expect, it } from 'vitest';
import { BG_PREFIX, LOCALES, readCatalog } from '../../scripts/i18n.mjs';
import { readChime } from '../../src/chime';
import { clockTime, dialOf, format, resolveLocale } from '../../src/i18n';
import { parseRequest } from '../../src/messages';
import { chimeOf, isExtChime, matchSite, normalizeHost, readExt, readSettings } from '../../src/settings';
import { BADGE, badgeOf, pillCopy, popupState, viewOf } from '../../src/status';

const live = (patch: Partial<ISession>): ISession => ({
  v: 1,
  id: 'x',
  plan: { type: 'indefinite' },
  presetId: 'pinf',
  mode: 'standard',
  startedAt: 0,
  endsAt: null,
  status: 'active',
  pausedAt: null,
  pausedMs: 0,
  endedAt: null,
  endReason: null,
  awakeSeconds: 0,
  modeState: {},
  source: 'ext',
  ...patch,
});

const timed = (patch: Partial<ISession> = {}) =>
  live({ plan: { type: 'duration', ms: 3_600_000 }, presetId: 'p60', endsAt: 3_600_000, ...patch });

describe('views, badge and pill (the extension board)', () => {
  it('reads ready, awake, paused and blocked from the lock and the session', () => {
    expect(viewOf('idle', null)).toBe('ready');
    expect(viewOf('held', live({}))).toBe('awake');
    expect(viewOf('idle', live({ status: 'paused', pausedAt: 1 }))).toBe('paused');
    expect(viewOf('denied', null)).toBe('blocked');
    expect(viewOf('unsupported', null)).toBe('blocked');
    expect(viewOf('idle', live({ status: 'completed' }))).toBe('ready');
  });

  it('badge: none when ready, green minutes while awake, amber II paused, red ! blocked', () => {
    expect(badgeOf('ready', null, 0, true)).toBeNull();
    expect(badgeOf('awake', timed(), 60_000 * 22 + 1, true)).toEqual({ text: '38', ...BADGE.awake });
    expect(badgeOf('awake', live({}), 0, true)?.text).toBe('∞');
    expect(badgeOf('awake', timed({ endsAt: 4 * 3_600_000 }), 0, true)?.text).toBe('4h');
    expect(badgeOf('awake', timed(), 0, false)?.text).toBe('ON');
    expect(badgeOf('paused', timed({ status: 'paused', pausedAt: 0 }), 0, true)).toEqual({
      text: 'II',
      ...BADGE.paused,
    });
    expect(badgeOf('blocked', null, 0, true)).toEqual({ text: '!', ...BADGE.blocked });
    expect(BADGE.awake).toEqual({ bg: '#3DF58E', fg: '#12161D' });
    expect(BADGE.paused).toEqual({ bg: '#FFC53D', fg: '#12161D' });
    expect(BADGE.blocked).toEqual({ bg: '#FF6B81', fg: '#12161D' });
  });

  it('pill words follow the view, with the minutes left and the hidden-tab reason', () => {
    expect(pillCopy('ready', 'idle', null, 0)).toEqual({ key: 'ext.pill.ready' });
    expect(pillCopy('awake', 'held', timed(), 60_000 * 22)).toEqual({ key: 'ext.pill.awake', vars: { minutes: 38 } });
    expect(pillCopy('awake', 'held', live({}), 0)).toEqual({ key: 'ext.pill.awakeOpen' });
    const hidden = timed({ status: 'paused', pausedAt: 0, modeState: { hidden: true } });
    expect(pillCopy('paused', 'idle', hidden, 0)).toEqual({ key: 'ext.pill.hidden' });
    expect(pillCopy('blocked', 'unsupported', null, 0)).toEqual({ key: 'ext.pill.unsupported' });
    expect(pillCopy('blocked', 'denied', null, 0)).toEqual({ key: 'ext.pill.blocked' });
  });

  it('tells the popup which of its nine states to draw', () => {
    const state = (view: 'ready' | 'awake' | 'paused' | 'blocked', session: ISession | null) =>
      popupState({ view, lock: 'idle', session }, 3_700_000);
    expect(popupState(null, 0)).toBe('ready');
    expect(state('ready', null)).toBe('ready');
    expect(popupState({ view: 'ready', lock: 'requesting', session: live({}) }, 0)).toBe('starting');
    expect(state('awake', timed())).toBe('awake');
    expect(state('awake', live({}))).toBe('open');
    expect(state('paused', timed({ status: 'paused', pausedAt: 0 }))).toBe('paused');
    expect(state('paused', timed({ status: 'paused', pausedAt: 0, modeState: { hidden: true } }))).toBe('hidden');
    expect(state('blocked', null)).toBe('blocked');
    expect(popupState({ view: 'blocked', lock: 'unsupported', session: null }, 0)).toBe('unsupported');
  });

  it('says time is up after a completed session only, and only for half a day', () => {
    const done = timed({ status: 'completed', endReason: 'completed', endedAt: 3_600_000 });
    const at = (session: ISession, now: number) => popupState({ view: 'ready', lock: 'idle', session }, now);
    expect(at(done, 3_700_000)).toBe('finished');
    expect(at(done, 3_600_000 + 12 * 3_600_000)).toBe('ready');
    expect(at(timed({ status: 'aborted', endReason: 'user', endedAt: 3_600_000 }), 3_700_000)).toBe('ready');
  });

  it('ships the worker its pill words in every locale', () => {
    for (const locale of LOCALES) {
      const keys = Object.keys(readCatalog(locale)).filter((k) => k.startsWith(BG_PREFIX));
      expect(keys.length, locale).toBe(8);
    }
  });
});

describe('settings and auto-wake matcher', () => {
  it('keeps telemetry and notifications off and defaults to the one-hour chip', () => {
    expect(readSettings(undefined).telemetry).toBe(false);
    expect(readSettings({ telemetry: true }).telemetry).toBe(false);
    expect(readSettings({ notifications: true }).notifications).toBe(false);
    expect(readSettings(undefined).defaultPreset).toBe('p60');
    expect(readSettings({ defaultPreset: 'p45' }).defaultPreset).toBe('p60');
    expect(readSettings({ defaultPreset: 'pinf' }).defaultPreset).toBe('pinf');
  });

  it('is silent until a chime is chosen, and reads the three choices Options offers', () => {
    expect(readSettings(undefined).sound.id).toBe('none');
    expect(chimeOf(readSettings(undefined))).toBe('none');
    expect(chimeOf(readSettings({ sound: { id: 'chime', volume: 0.6 } }))).toBe('chime');
    expect(chimeOf(readSettings({ sound: { id: 'bell', volume: 0.6 } }))).toBe('bell');
    expect(chimeOf(readSettings({ sound: { id: 'birds', volume: 0.6 } }))).toBe('chime');
    expect(isExtChime('bell')).toBe(true);
    expect(isExtChime('birds')).toBe(false);
  });

  it('writes the clock the way each language does', () => {
    const at = new Date(2026, 9, 31, 14, 5).getTime();
    expect(clockTime(at, 'en')).toBe('2:05 PM');
    expect(clockTime(at, 'en', true)).toBe('14:05');
    expect(clockTime(at, 'de')).toBe('14:05');
    expect(clockTime(at, 'ja')).toBe('午後2:05');
    expect(clockTime(at, 'zh')).toBe('下午2:05');
    expect(dialOf('en', null)).toBe(12);
    expect(dialOf('en', true)).toBe(24);
    expect(dialOf('fr', null)).toBe(24);
  });

  it('normalises pasted sites and refuses anything that is not an https host', () => {
    expect(normalizeHost('https://Docs.Example.com/path?q=1')).toBe('docs.example.com');
    expect(normalizeHost(' meet.example.com ')).toBe('meet.example.com');
    expect(normalizeHost('*.example.com')).toBe('*.example.com');
    expect(normalizeHost('http://example.com')).toBeNull();
    expect(normalizeHost('localhost')).toBeNull();
    expect(normalizeHost('192.168.0.1')).toBeNull();
    expect(normalizeHost('javascript:alert(1)')).toBeNull();
    expect(normalizeHost('')).toBeNull();
  });

  it('matches exact hosts and wildcard subdomains over https only', () => {
    const sites = [
      { host: 'meet.example.com', durationMin: null },
      { host: '*.work.test', durationMin: 60 },
    ];
    expect(matchSite('https://meet.example.com/abc', sites)?.host).toBe('meet.example.com');
    expect(matchSite('https://other.example.com/', sites)).toBeNull();
    expect(matchSite('http://meet.example.com/', sites)).toBeNull();
    expect(matchSite('https://a.b.work.test/', sites)?.durationMin).toBe(60);
    expect(matchSite('https://work.test/', sites)?.host).toBe('*.work.test');
    expect(matchSite(undefined, sites)).toBeNull();
    expect(matchSite('not a url', sites)).toBeNull();
  });

  it('sanitises stored extension settings and reads an older record as the defaults', () => {
    const ext = readExt({
      level: 'system',
      schedules: [{ id: 'ok', days: [1], start: '09:00', end: '17:00' }],
      badge: 'no',
      releaseHidden: 1,
      autostart: { browserStart: true, sites: [{ host: 'HTTPS://X.Example.com' }, { host: 'nope' }] },
    });
    expect(ext).toEqual({
      v: 1,
      badge: true,
      releaseHidden: false,
      autostart: { on: true, sites: [{ host: 'x.example.com', durationMin: null }] },
    });
    expect(readExt({ badge: false, releaseHidden: true, autostart: { on: false } })).toMatchObject({
      badge: false,
      releaseHidden: true,
      autostart: { on: false, sites: [] },
    });
  });
});

describe('messages, chime and i18n helpers', () => {
  it('accepts only the documented request shapes', () => {
    expect(parseRequest({ type: 'start', presetId: 'p30' })).toEqual({ type: 'start', presetId: 'p30' });
    expect(parseRequest({ type: 'start', presetId: 'p60', tab: { tabId: 4, windowId: 1 } })).toEqual({
      type: 'start',
      presetId: 'p60',
      tab: { tabId: 4, windowId: 1 },
    });
    expect(parseRequest({ type: 'start', presetId: 'p60', tab: { tabId: -1 } })).toEqual({
      type: 'start',
      presetId: 'p60',
    });
    expect(parseRequest({ type: 'pause' })).toEqual({ type: 'pause' });
    expect(parseRequest({ type: 'resume' })).toEqual({ type: 'resume' });
    expect(parseRequest({ type: 'start', presetId: 'p45' })).toBeNull();
    expect(parseRequest({ type: 'until', wall: '18:30' })).toBeNull();
    expect(parseRequest({ type: 'level', level: 'system' })).toBeNull();
    expect(parseRequest(null)).toBeNull();
  });

  it('reads the chime the worker asks the offscreen page for', () => {
    expect(readChime('?kind=bell&volume=0.4')).toEqual({ kind: 'bell', volume: 0.4 });
    expect(readChime('?kind=two&volume=7')).toEqual({ kind: 'two', volume: 1 });
    expect(readChime('?kind=siren')).toEqual({ kind: 'off', volume: 0.6 });
  });

  it('formats placeholders and resolves the locale', () => {
    expect(format('Remove {site}', { site: 'a.test' })).toBe('Remove a.test');
    expect(resolveLocale(null, 'pt-BR')).toBe('pt-br');
    expect(resolveLocale('ja', 'en-US')).toBe('ja');
    expect(resolveLocale('xx', 'sv-SE')).toBe('en');
  });
});
