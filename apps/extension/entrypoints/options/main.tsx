import { Icon, Logo, mount, Sign, ToolbarIcon } from '../../src/ui';
import './options.css';
import { STORAGE_KEYS } from '@awaketab/core';
import * as m from 'motion/react-m';
import { Switch, ToggleGroup } from 'radix-ui';
import { useCallback, useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { browser } from 'wxt/browser';
import type { IExtApi, ITab } from '../../src/api';
import { loadPage, watchTheme, type IPageContext } from '../../src/page';
import {
  chimeOf,
  EXT_CHIMES,
  EXT_KEYS,
  isExtChime,
  normalizeHost,
  originPattern,
  readExt,
  readSettings,
  type IExtSettings,
  type TExtChime,
} from '../../src/settings';

const APP_URL = 'https://awaketab.com/?source=ext';
const SHORTCUTS_URL = 'chrome://extensions/shortcuts';
const EXAMPLE = 'recipes.example.org';
const MAC_KEYS: Record<string, string> = { '⌥': 'Alt', '⇧': 'Shift', '⌘': 'Cmd', '⌃': 'Ctrl' };

type TAdding =
  | { step: 'idle' }
  | { step: 'asking' }
  | { step: 'wrong' }
  | { step: 'twice'; site: string }
  | { step: 'denied'; site: string };

const IDLE: TAdding = { step: 'idle' };

interface ISwitchRowProps {
  title: string;
  desc: string;
  checked: boolean;
  onChange: (on: boolean) => void;
}

function SwitchRow({ title, desc, checked, onChange }: ISwitchRowProps) {
  return (
    <Switch.Root className="xo-row" checked={checked} onCheckedChange={onChange}>
      <span className="xo-text">
        <span className="xo-title">{title}</span>
        <span className="xo-desc">{desc}</span>
      </span>
      <span className="at-switch" data-state={checked ? 'checked' : 'unchecked'} aria-hidden="true">
        <Icon name="check" size={14} stroke={3} />
        <Switch.Thumb className="at-switch-thumb" />
      </span>
    </Switch.Root>
  );
}

// The sites the user was just on: the tabs Chrome lets us read (activeTab after a toolbar click, or a site already
// granted), most recently used first.
function readableSites(tabs: ITab[]): string[] {
  return tabs
    .filter((tab) => tab.url?.startsWith('https://'))
    .sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0))
    .map((tab) => normalizeHost(tab.url ?? ''))
    .filter((host): host is string => host !== null);
}

// Chrome writes the shortcut as "Alt+Shift+A", and as "⌥⇧A" on a Mac.
function shortcutKeys(shortcut: string): string[] {
  const parts: string[] = shortcut.includes('+') ? shortcut.split('+') : (shortcut.match(/[⌃⌥⇧⌘]|[^⌃⌥⇧⌘]+/gu) ?? []);
  return parts.map((part) => MAC_KEYS[part] ?? part);
}

function Options({ ctx, first }: { ctx: IPageContext; first: IExtSettings }) {
  const { api, t } = ctx;
  const [ext, setExt] = useState<IExtSettings>(first);
  const [chime, setChime] = useState<TExtChime>(chimeOf(ctx.settings));
  const [seen, setSeen] = useState<string[]>([]);
  const [keys, setKeys] = useState<string[]>([]);
  const [value, setValue] = useState('');
  const [adding, setAdding] = useState<TAdding>(IDLE);
  const [added, setAdded] = useState<string | null>(null);
  const [said, setSaid] = useState('');
  const latest = useRef(first);
  const field = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => watchTheme(ctx.settings.theme, () => undefined), [ctx.settings.theme]);

  // The browser's question can stay open while a switch changes, so every save starts from the latest settings.
  const save = useCallback(
    (change: (now: IExtSettings) => IExtSettings) => {
      const next = change(latest.current);
      latest.current = next;
      setExt(next);
      void api.storage.local.set({ [EXT_KEYS.ext]: next });
    },
    [api],
  );

  const pickChime = async (id: string) => {
    if (!isExtChime(id)) return;
    setChime(id);
    // Read the settings again first: the popup may have saved a new length since this page opened.
    const stored = await api.storage.local.get(STORAGE_KEYS.settings);
    const settings = readSettings(stored[STORAGE_KEYS.settings]);
    await api.storage.local.set({ [STORAGE_KEYS.settings]: { ...settings, sound: { ...settings.sound, id } } });
  };

  const look = useCallback(async () => {
    const [tabs, commands] = await Promise.all([
      api.tabs.query({}).catch(() => []),
      api.commands.getAll().catch(() => []),
    ]);
    setSeen(readableSites(tabs));
    setKeys(shortcutKeys(commands.find((command) => command.name === 'toggle')?.shortcut ?? ''));
  }, [api]);

  // Coming back to this tab from the site is the usual way in, so look again whenever the page is shown.
  useEffect(() => {
    void look();
    const onShow = () => {
      if (document.visibilityState === 'visible') void look();
    };
    document.addEventListener('visibilitychange', onShow);
    window.addEventListener('focus', onShow);
    return () => {
      document.removeEventListener('visibilitychange', onShow);
      window.removeEventListener('focus', onShow);
    };
  }, [look]);

  const sites = ext.autostart.sites;
  const recent = seen.find((host) => !sites.some((site) => site.host === host)) ?? null;

  const ask = async (host: string) => {
    setAdding({ step: 'asking' });
    // Asked straight from the click, so Chrome sees the user's gesture.
    const granted = await api.permissions.request({ origins: [originPattern(host)] }).catch(() => false);
    if (!granted) {
      setAdding({ step: 'denied', site: host });
      return;
    }
    save((now) => ({
      ...now,
      autostart: { ...now.autostart, sites: [...now.autostart.sites, { host, durationMin: null }] },
    }));
    setAdding(IDLE);
    setAdded(host);
    setValue('');
    setSaid(t('ext.options.added', { site: host }));
    field.current?.focus();
  };

  const add = (text: string) => {
    if (adding.step === 'asking') return;
    // Only secure sites can be matched, and nearly every plain address leads to one.
    const host = normalizeHost(text.trim().replace(/^http:\/\//iu, 'https://'));
    if (!host) setAdding({ step: 'wrong' });
    else if (sites.some((site) => site.host === host)) setAdding({ step: 'twice', site: host });
    else {
      setValue(host);
      void ask(host);
      return;
    }
    field.current?.focus();
  };

  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    add(value);
  };

  const remove = (host: string, index: number) => {
    void api.permissions.remove({ origins: [originPattern(host)] }).catch(() => false);
    const buttons = list.current?.querySelectorAll('button');
    const next = buttons?.[index + 1] ?? field.current;
    next?.focus();
    save((now) => ({
      ...now,
      autostart: { ...now.autostart, sites: now.autostart.sites.filter((site) => site.host !== host) },
    }));
    if (adding.step !== 'asking') setAdding(IDLE);
    setSaid(t('ext.options.removed', { site: host }));
  };

  const asking = adding.step === 'asking';
  const denied = adding.step === 'denied' ? adding.site : null;
  let error = '';
  if (adding.step === 'wrong') error = t('ext.options.wrong');
  else if (adding.step === 'twice') error = t('ext.options.twice', { site: adding.site });

  return (
    <div className="xo" data-root>
      <header className="xo-head">
        <p className="at-logo">
          <Logo />
        </p>
        <a className="at-link" href={APP_URL} target="_blank" rel="noopener" aria-label={t('ext.foot.open.aria')}>
          {t('ext.foot.open')}
          <Icon name="open" size={18} />
        </a>
      </header>

      <main className="xo-main">
        <div className="xo-side">
          <h1 className="xo-h1">{t('ext.options.heading')}</h1>
          <p className="xo-lead">{t('ext.options.saved')}</p>
          <div className="xo-peek" aria-hidden="true">
            <span className="xo-peek-bar">
              <ToolbarIcon badge={ext.badge ? '38' : 'ON'} />
            </span>
            <p className="xo-small">{t('ext.options.peek')}</p>
          </div>
        </div>

        <div className="xo-sets">
          <section aria-labelledby="xo-sites-h">
            <h2 id="xo-sites-h" className="xo-h2">
              {t('ext.options.sites')}
            </h2>
            <SwitchRow
              title={t('ext.options.auto')}
              desc={t('ext.options.auto.desc')}
              checked={ext.autostart.on}
              onChange={(on) => save((now) => ({ ...now, autostart: { ...now.autostart, on } }))}
            />
            {sites.length ? (
              <ul ref={list} className="xo-sites" aria-labelledby="xo-sites-h" data-sites>
                {sites.map((site, index) => (
                  <li key={site.host} className={site.host === added ? 'xo-site at-fade' : 'xo-site'}>
                    <Icon name="globe" />
                    <span className="xo-host">{site.host}</span>
                    {site.host === added ? <span className="xo-fresh">{t('ext.options.fresh')}</span> : null}
                    <button
                      type="button"
                      className="at-btn at-btn-quiet xo-remove"
                      onClick={() => remove(site.host, index)}
                      aria-label={t('ext.options.remove', { site: site.host })}
                    >
                      {t('ext.options.remove.short')}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="xo-none">
                <p className="xo-none-title">{t('ext.options.empty')}</p>
                <p className="xo-lead">{t('ext.options.empty.desc')}</p>
              </div>
            )}

            {denied ? (
              <div className="xo-message" role="alert">
                <Sign state="unsupported" size={24} />
                <p>
                  <b>{t('ext.options.denied', { site: denied })}</b> {t('ext.options.denied.why')}
                </p>
                <button type="button" className="at-btn at-btn-sm" onClick={() => void ask(denied)} data-ask-again>
                  {t('ext.options.askAgain')}
                </button>
              </div>
            ) : null}

            <form className="xo-add" onSubmit={submit} noValidate>
              <label className="xo-label" htmlFor="xo-site">
                {t('ext.options.field')}
              </label>
              <div className="xo-addrow">
                <input
                  ref={field}
                  id="xo-site"
                  className="xo-input"
                  type="text"
                  inputMode="url"
                  autoCapitalize="none"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={EXAMPLE}
                  value={value}
                  readOnly={asking}
                  aria-invalid={error !== ''}
                  aria-describedby="xo-help"
                  onChange={(event) => {
                    setValue(event.target.value);
                    setAdding(IDLE);
                  }}
                  data-site
                />
                <button
                  type="submit"
                  className={asking ? 'at-btn' : 'at-btn at-btn-primary'}
                  aria-disabled={asking}
                  data-add
                >
                  {asking ? <span className="at-spin" aria-hidden="true" /> : <Icon name="plus" />}
                  {asking ? t('ext.options.asking') : t('ext.options.add')}
                </button>
              </div>
              {error ? (
                <p key={adding.step} id="xo-help" className="xo-note xo-note-error" role="alert">
                  <Icon name="alert" />
                  <span>{error}</span>
                </p>
              ) : (
                <p id="xo-help" className="xo-note">
                  {asking ? t('ext.options.waiting') : t('ext.options.help')}
                </p>
              )}
              {recent && adding.step === 'idle' ? (
                <button
                  type="button"
                  className="at-btn at-btn-quiet xo-recent"
                  onClick={() => add(recent)}
                  data-add-recent
                >
                  <Icon name="recent" />
                  <span>{t('ext.options.recent', { site: recent })}</span>
                </button>
              ) : null}
            </form>
            <p className="at-sr" role="status">
              {asking ? t('ext.options.waiting') : said}
            </p>
          </section>

          <section aria-labelledby="xo-run-h">
            <h2 id="xo-run-h" className="xo-h2">
              {t('ext.options.running')}
            </h2>
            <SwitchRow
              title={t('ext.options.badge')}
              desc={t('ext.options.badge.desc')}
              checked={ext.badge}
              onChange={(on) => save((now) => ({ ...now, badge: on }))}
            />
            <SwitchRow
              title={t('ext.options.hidden')}
              desc={t('ext.options.hidden.desc')}
              checked={ext.releaseHidden}
              onChange={(on) => save((now) => ({ ...now, releaseHidden: on }))}
            />
          </section>

          <section aria-labelledby="xo-end-h">
            <h2 id="xo-end-h" className="xo-h2">
              {t('ext.options.end')}
            </h2>
            <div className="xo-row xo-pick">
              <span className="xo-text">
                <span id="xo-chime-h" className="xo-title">
                  {t('ext.options.chime')}
                </span>
                <span id="xo-chime-d" className="xo-desc">
                  {t('ext.options.chime.desc')}
                </span>
              </span>
              <ToggleGroup.Root
                type="single"
                role="radiogroup"
                value={chime}
                onValueChange={(id) => void pickChime(id)}
                aria-labelledby="xo-chime-h"
                aria-describedby="xo-chime-d"
                className="xo-seg"
                data-chime
              >
                {EXT_CHIMES.map((id) => (
                  <ToggleGroup.Item key={id} value={id} className="xo-seg-item" data-chime-id={id}>
                    {chime === id ? (
                      <m.span
                        layoutId="xo-thumb"
                        className="xo-thumb"
                        style={{ borderRadius: 8 }}
                        layoutDependency={chime}
                        aria-hidden="true"
                      />
                    ) : null}
                    <span className="xo-seg-text">{t(`ext.options.chime.${id}`)}</span>
                  </ToggleGroup.Item>
                ))}
              </ToggleGroup.Root>
            </div>
          </section>

          <section aria-labelledby="xo-keys-h">
            <h2 id="xo-keys-h" className="xo-h2">
              {t('ext.options.keys')}
            </h2>
            <div className="xo-row xo-pick">
              <span className="xo-text">
                <span className="xo-title">{t('ext.options.keys.toggle')}</span>
                <span className="xo-desc">{t('ext.options.keys.desc')}</span>
              </span>
              <span className="xo-keys">
                {keys.length ? (
                  keys.map((name) => (
                    <kbd key={name} className="xo-key">
                      {name}
                    </kbd>
                  ))
                ) : (
                  <span className="xo-desc">{t('ext.options.keys.unset')}</span>
                )}
              </span>
              <button
                type="button"
                className="at-btn at-btn-quiet"
                onClick={() => void api.tabs.create({ url: SHORTCUTS_URL })}
                data-shortcuts
              >
                {t('ext.options.keys.change')}
              </button>
            </div>
          </section>

          <p className="xo-limit">{t('ext.options.limit')}</p>
        </div>
      </main>
    </div>
  );
}

async function boot(): Promise<void> {
  const api = browser as unknown as IExtApi;
  const [ctx, stored] = await Promise.all([loadPage(api), api.storage.local.get(EXT_KEYS.ext)]);
  document.title = ctx.t('ext.options.title');
  mount(<Options ctx={ctx} first={readExt(stored[EXT_KEYS.ext])} />);
}

void boot();
