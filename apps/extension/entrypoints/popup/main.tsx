import { Icon, Light, Logo, mount, secondsSinceMidnight, Sign, useNow, type ILight, type TSign } from '../../src/ui';
import './popup.css';
import type { ISession } from '@awaketab/core';
import { useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';
import { ToggleGroup } from 'radix-ui';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { browser } from 'wxt/browser';
import { Face } from '../../../site/components/face/face';
import { toFaceId, type TFaceState } from '../../../site/components/face/model';
import type { IExtApi, IStorageChange } from '../../src/api';
import { clockTime, dialOf } from '../../src/i18n';
import type { IExtState, ITabRef, TExtRequest } from '../../src/messages';
import { loadPage, resolveTheme, send, watchTheme, type IPageContext, type TPageTheme } from '../../src/page';
import { EXT_PRESETS, isExtPreset, presetOf, type TExtPreset } from '../../src/settings';
import {
  isLive,
  pillCopy,
  popupState,
  remainingMs,
  tabOf,
  totalMs,
  type TExtView,
  type TPopupState,
} from '../../src/status';

const APP_URL = 'https://awaketab.com/?source=ext';
const FIX_URL = 'https://awaketab.com/help?source=ext';
const PRESET_SEC: Record<TExtPreset, number> = { p15: 900, p30: 1800, p60: 3600, pinf: 0 };
// A start that is answered sooner goes straight to awake, so "Starting…" never flashes by.
const STARTING_AFTER_MS = 80;
const FRESH_MS = 3_000;

interface ILook {
  sign: TSign;
  face: TFaceState;
  view: TExtView;
  light: ILight;
}

const LOOK: Record<TPopupState, ILook> = {
  ready: { sign: 'idle', face: 'idle', view: 'ready', light: { p: 0.5, slat: 0.2, glow: 0.85 } },
  starting: { sign: 'starting', face: 'starting', view: 'ready', light: { p: 0.5, slat: 0.42, glow: 0.85 } },
  awake: { sign: 'running', face: 'running', view: 'awake', light: { p: 0, slat: 1, glow: 0.93 } },
  open: { sign: 'running', face: 'running', view: 'awake', light: { p: -0.12, slat: 1, glow: 0.93 } },
  paused: { sign: 'paused', face: 'paused', view: 'paused', light: { p: 0, slat: 0.5, glow: 0.8 } },
  hidden: { sign: 'needsyou', face: 'paused', view: 'paused', light: { p: 0, slat: 1, glow: 0.4 } },
  blocked: { sign: 'blocked', face: 'blocked', view: 'blocked', light: { p: 0, slat: 1, glow: 0 } },
  unsupported: { sign: 'unsupported', face: 'unsupported', view: 'blocked', light: { p: 0, slat: 1, glow: 0 } },
  finished: { sign: 'ended', face: 'up', view: 'ready', light: { p: 0.94, slat: 1, glow: 0.7 } },
};

function elapsedMs(s: ISession, now: number): number {
  const pausedNow = s.status === 'paused' && s.pausedAt !== null ? now - s.pausedAt : 0;
  return Math.max(0, now - s.startedAt - s.pausedMs - pausedNow);
}

function isTomorrow(at: number, now: number): boolean {
  const day = new Date(now);
  day.setDate(day.getDate() + 1);
  return new Date(at).toDateString() === day.toDateString();
}

async function activeTab(api: IExtApi): Promise<ITabRef | undefined> {
  try {
    const [tab] = await api.tabs.query({ active: true, currentWindow: true });
    return tab?.id !== undefined && tab.windowId !== undefined ? { tabId: tab.id, windowId: tab.windowId } : undefined;
  } catch {
    return undefined;
  }
}

interface ITimeLineProps {
  p: number;
  paused: boolean;
  start: string;
  end: string;
  label: string;
}

function TimeLine({ p, paused, start, end, label }: ITimeLineProps) {
  return (
    <div className="xp-day" role="img" aria-label={label} data-paused={paused} style={{ '--p': p } as CSSProperties}>
      <span className="xp-past" />
      <span className="xp-rail">
        <span className="xp-left" />
      </span>
      <span className="xp-here">
        <i />
      </span>
      <span className="xp-from">{start}</span>
      <span className="xp-to">{end}</span>
    </div>
  );
}

function Popup({ ctx, first }: { ctx: IPageContext; first: IExtState | null }) {
  const { api, t, locale } = ctx;
  const [state, setState] = useState<IExtState | null>(first);
  const [failed, setFailed] = useState(first === null);
  const [starting, setStarting] = useState(false);
  const [chosen, setChosen] = useState<TExtPreset>(presetOf(ctx.settings));
  const [theme, setTheme] = useState<TPageTheme>(() => resolveTheme(ctx.settings.theme));
  const now = useNow();
  const reduced = useReducedMotion() === true;
  const main = useRef<HTMLElement | null>(null);
  const setMain = useCallback((el: HTMLElement | null) => {
    main.current = el;
  }, []);

  useEffect(() => watchTheme(ctx.settings.theme, setTheme), [ctx.settings.theme]);

  const refresh = useCallback(async () => {
    const next = await send(api, { type: 'state' });
    if (next) {
      setState(next);
      setFailed(false);
    }
  }, [api]);

  // The worker writes the session to storage on every change, so a local change means the state moved.
  useEffect(() => {
    const onChange = (_changes: Record<string, IStorageChange>, area: string) => {
      if (area === 'local') void refresh();
    };
    api.storage.onChanged.addListener(onChange);
    return () => {
      api.storage.onChanged.removeListener(onChange);
    };
  }, [api, refresh]);

  const act = async (request: TExtRequest) => {
    const next = await send(api, request);
    setFailed(next === null);
    if (next) setState(next);
  };

  const start = async (presetId: TExtPreset) => {
    setChosen(presetId);
    const timer = window.setTimeout(() => setStarting(true), STARTING_AFTER_MS);
    const tab = await activeTab(api);
    await act(tab ? { type: 'start', presetId, tab } : { type: 'start', presetId });
    window.clearTimeout(timer);
    setStarting(false);
  };

  const goToTab = async () => {
    const ref = tabOf(state?.session);
    if (!ref) return;
    try {
      // Both are sent at once: the popup closes as soon as either takes the focus.
      await Promise.all([
        api.tabs.update(ref.tabId, { active: true }),
        api.windows?.update(ref.windowId, { focused: true }),
      ]);
      window.close();
    } catch {
      // The tab is gone, so there is nothing to come back to: the same rule as closing it.
      await act({ type: 'stop' });
    }
  };

  const openOptions = async () => {
    await api.runtime.openOptionsPage();
    window.close();
  };

  const key: TPopupState = starting ? 'starting' : popupState(state, now);
  const look = LOOK[key];

  // When the state last changed, 0 while it is the one the popup opened with: only a change moves the light.
  const [turn, setTurn] = useState({ key, at: 0 });
  if (turn.key !== key) setTurn({ key, at: now });
  const fresh = turn.at > 0 && now - turn.at < FRESH_MS;

  // A button that left with its state must not take the keyboard with it.
  useEffect(() => {
    if (!document.activeElement || document.activeElement === document.body) main.current?.focus();
  }, [key]);

  const session = state?.session ?? null;
  const live = key !== 'starting' && isLive(session) ? session : null;
  const clock24h = ctx.settings.ambient.clock24h;
  const time = (at: number) => clockTime(at, locale, clock24h);
  const indef = live ? live.endsAt === null : chosen === 'pinf';
  const total = live ? Math.round((totalMs(live) ?? 3_600_000) / 1000) : PRESET_SEC[chosen] || 3600;
  const left = live ? remainingMs(live, now) : null;
  let remain = PRESET_SEC[chosen];
  if (live) remain = indef ? Math.floor(elapsedMs(live, now) / 1000) : Math.min(total, Math.ceil((left ?? 0) / 1000));
  const endAt = now + remain * 1000;
  const endedAt = session?.endedAt ?? now;

  // The light and the line move every half minute, once a minute with reduced motion.
  const step = reduced ? 60 : 30;
  const passed = Math.floor((total - remain) / step) * step;
  const share = Math.min(1, Math.max(0, passed / total));
  const light = live ? { ...look.light, p: indef ? LOOK.open.light.p : share } : look.light;
  let lightTime = 'var(--at-time-light)';
  if (fresh) lightTime = key === 'finished' ? 'var(--at-time-dusk)' : 'var(--at-time-dawn)';

  const pill = pillCopy(look.view, state?.lock ?? 'idle', live, now);
  let words = t(pill.key, pill.vars);
  if (key === 'starting') words = t('ext.status.starting');
  else if (key === 'finished') words = t('ext.status.finished', { time: time(endedAt) });

  // The face's own words are English; the popup hands it the reader's language and clock.
  let faceTop = t('ext.face.ready');
  let faceEnd = indef ? t('ext.face.open') : t('ext.face.until', { time: time(endAt) });
  let faceSays = '';
  if (key === 'starting') faceTop = t('ext.face.starting');
  else if (key === 'awake' || key === 'open') {
    faceTop = indef ? t('ext.face.awakeFor') : t('ext.face.left');
    faceSays = t('ext.face.awake');
  } else if (key === 'paused') {
    faceTop = t('ext.face.paused');
    faceEnd = t('ext.face.stopped');
  } else if (key === 'hidden') faceTop = t('ext.face.blocked');
  else if (key === 'blocked' || key === 'unsupported') {
    faceTop = t('ext.face.blocked');
    faceEnd = t('ext.face.idle');
  } else if (key === 'finished') {
    faceTop = t('ext.face.up');
    faceEnd = t('ext.face.ended', { time: time(endedAt) });
  } else if (!indef) faceEnd = t('ext.face.ends', { minutes: Math.round(total / 60), time: time(endAt) });

  const say = (): ReactNode => {
    if (failed) {
      return (
        <p className="xp-say" role="alert">
          <b>{t('ext.noAnswer')}</b> {t('ext.noAnswer.fix')}
        </p>
      );
    }
    if (key === 'hidden') return <p className="xp-say">{t('ext.say.hidden')}</p>;
    if (key === 'blocked') return <p className="xp-say">{t('ext.say.blocked')}</p>;
    if (key === 'unsupported') return <p className="xp-say">{t('ext.say.unsupported')}</p>;
    if (key === 'finished' && session) {
      const length = isExtPreset(session.presetId)
        ? t(`ext.chip.${session.presetId}.aria`)
        : t('ext.len.minutes', { minutes: Math.round(elapsedMs(session, endedAt) / 60_000) });
      return <p className="xp-say">{t('ext.say.finished', { length, time: time(session.startedAt) })}</p>;
    }
    if (live && indef) {
      const line = key === 'paused' ? 'ext.say.pausedOpen' : 'ext.say.open';
      return <p className="xp-say">{t(line, { time: time(live.startedAt) })}</p>;
    }
    const tomorrow = isTomorrow(endAt, now);
    if (live) {
      const begin = time(live.startedAt);
      const end = tomorrow ? t('ext.tomorrow', { time: time(endAt) }) : time(endAt);
      return (
        <TimeLine
          p={share}
          paused={key === 'paused'}
          start={begin}
          end={end}
          label={t('ext.line', { start: begin, end })}
        />
      );
    }
    if (indef) return <p className="xp-say">{t('ext.say.noEnd')}</p>;
    return (
      <p className="xp-say">
        <b>{t(tomorrow ? 'ext.ends.tomorrow' : 'ext.ends', { time: time(endAt) })}</b>
      </p>
    );
  };

  const swap = fresh ? 'at-fade xp-words' : 'xp-words';
  const button = (icon: ReactNode, label: string, onPress: () => void) => (
    <button type="button" ref={setMain} className="at-btn at-btn-primary at-btn-full" onClick={onPress} data-primary>
      <span key={key} className={swap}>
        {icon}
        {label}
      </span>
    </button>
  );
  const stop = (
    <button type="button" className="at-btn at-btn-full" onClick={() => void act({ type: 'stop' })} data-stop>
      <Icon name="stop" size={18} />
      {t('ext.stop')}
    </button>
  );

  const actions = (): ReactNode => {
    switch (key) {
      case 'starting':
        return (
          <button type="button" ref={setMain} className="at-btn at-btn-full" aria-disabled="true" data-primary>
            <span key={key} className={swap}>
              <span className="at-spin" aria-hidden="true" />
              {t('ext.starting')}
            </span>
          </button>
        );
      case 'awake':
      case 'open':
        return (
          <>
            {button(<Icon name="pause" size={18} />, t('ext.pause'), () => void act({ type: 'pause' }))}
            {stop}
          </>
        );
      case 'paused':
        return (
          <>
            {button(<Icon name="play" size={18} />, t('ext.resume'), () => void act({ type: 'resume' }))}
            {stop}
          </>
        );
      case 'hidden':
        return (
          <>
            {button(null, t('ext.goToTab'), () => void goToTab())}
            {stop}
          </>
        );
      case 'blocked':
      case 'unsupported':
        return (
          <>
            <a
              ref={setMain}
              className="at-btn at-btn-primary at-btn-full"
              href={FIX_URL}
              target="_blank"
              rel="noopener"
              aria-label={t('ext.fix.aria')}
              data-fix
            >
              {t('ext.fix')}
            </a>
            {key === 'blocked' ? (
              <button type="button" className="at-btn at-btn-full" onClick={() => void start(chosen)} data-again>
                {t('ext.tryAgain')}
              </button>
            ) : null}
          </>
        );
      case 'finished':
        return button(
          <Icon name="again" />,
          t('ext.startAgain', { length: t(`ext.len.${chosen}`) }),
          () => void start(chosen),
        );
      case 'ready':
        return button(
          <Icon name="play" size={18} />,
          t('ext.start', { length: t(`ext.len.${chosen}`) }),
          () => void start(chosen),
        );
    }
  };

  const pick = (value: string) => {
    if (!isExtPreset(value)) return;
    if (live) void start(value);
    else setChosen(value);
  };

  const refused = key === 'blocked' || key === 'unsupported';
  // Only a change of state is spoken; the minutes counting down are not.
  const spoken = refused ? 'assertive' : 'polite';

  return (
    <main className="xp" data-view={look.view} data-state={key} data-root>
      <Light {...light} time={lightTime} />

      <h1 className="at-logo xp-word">
        <Logo awake={key === 'awake' || key === 'open'} />
      </h1>

      <p
        className="xp-status"
        role={refused ? 'alert' : 'status'}
        aria-live={fresh ? spoken : 'off'}
        data-view={look.view}
        data-pill
      >
        <span key={key} className={swap}>
          <Sign state={look.sign} />
          <span>{words}</span>
        </span>
      </p>

      <div className="xp-clock">
        <Face
          face={toFaceId(ctx.settings.face)}
          theme={theme}
          state={look.face}
          remain={remain}
          total={total}
          indef={indef && key !== 'finished'}
          needs={key === 'hidden'}
          nowSec={secondsSinceMidnight(now)}
          size={236}
          bare
          fmt={dialOf(locale, clock24h)}
          lblTop={faceTop}
          lblEnd={faceEnd}
          lblCap={faceSays || faceTop}
          motion="auto"
        />
      </div>

      <div className="xp-line">{say()}</div>

      <div className="xp-act">{actions()}</div>

      {key === 'hidden' || refused ? null : (
        <div className="xp-len">
          {live ? (
            <p id="xp-again" className="xp-again">
              {t('ext.chips.again')}
            </p>
          ) : null}
          <ToggleGroup.Root
            type="single"
            role="radiogroup"
            value={live ? '' : chosen}
            onValueChange={pick}
            disabled={key === 'starting'}
            {...(live ? { 'aria-labelledby': 'xp-again' } : { 'aria-label': t('ext.chips') })}
            className="xp-lens"
            data-chips
          >
            {EXT_PRESETS.map((p) => (
              <ToggleGroup.Item
                key={p}
                value={p}
                className="xp-chip"
                aria-label={t(`ext.chip.${p}.aria`)}
                data-preset={p}
              >
                {!live && chosen === p ? (
                  <m.span
                    layoutId="xp-thumb"
                    layoutDependency={chosen}
                    className="xp-thumb"
                    style={{ borderRadius: 12 }}
                    aria-hidden="true"
                  />
                ) : null}
                <span className="xp-chip-text">{t(`ext.chip.${p}`)}</span>
              </ToggleGroup.Item>
            ))}
          </ToggleGroup.Root>
        </div>
      )}

      <button
        type="button"
        className="at-btn at-btn-quiet at-btn-sm xp-options"
        onClick={() => void openOptions()}
        data-options
      >
        <Icon name="options" />
        {t('ext.settings')}
      </button>

      <footer className="xp-foot">
        <span>{t('ext.foot.anyTab')}</span>
        <a
          className="at-link xp-open"
          href={APP_URL}
          target="_blank"
          rel="noopener"
          aria-label={t('ext.foot.open.aria')}
        >
          {t('ext.foot.open')}
          <Icon name="open" size={18} />
        </a>
      </footer>
    </main>
  );
}

async function boot(): Promise<void> {
  const api = browser as unknown as IExtApi;
  const [ctx, first] = await Promise.all([loadPage(api), send(api, { type: 'state' })]);
  mount(<Popup ctx={ctx} first={first} />);
}

void boot();
