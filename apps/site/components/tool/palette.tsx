'use client';

import { useEffect, useId, useState } from 'react';
import {
  AlarmClock,
  Bell,
  ChartNoAxesColumn,
  CircleHelp,
  Clock,
  Eye,
  Globe,
  History,
  Keyboard,
  Maximize,
  MessageSquare,
  Minus,
  Moon,
  Palette as PaletteIcon,
  Pause,
  PictureInPicture2,
  Play,
  Plus,
  Puzzle,
  Settings2,
  Share,
  Square,
  SunMedium,
  SwatchBook,
  Timer,
  Trash2,
  Volume2,
  X,
  type LucideIcon,
} from 'lucide-react';
import { FACE_IDS } from '@/components/face';
import { useMiniSetting } from '@/components/pip/mini-setting';
import { PIP_EVENT } from '@/components/pip/pip-launcher';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from '@/components/ui/command';
import { Kbd } from '@/components/ui/kbd';
import { useMounted } from '@/lib/surfaces/hooks';
import { pipSupport } from '@/lib/surfaces/pip';
import { localePath } from '@/i18n/locales';
import { ROUTES } from '@/lib/routes';
import { dayDate, dayDiff } from '@/lib/tool/clock';
import { readLength } from '@/lib/tool/length';
import { readTelemetry, setTelemetry, VIBES, type TChimeKind, type TThemeChoice } from '@/lib/tool/settings';
import { cn } from '@/lib/utils';
import { isAwake, isLive, wake } from '@/lib/wake';
import { useGlance, useTickValue, type IGlance } from './context';
import { carriedQuery, carryQuery, matches } from './panels/find';
import { usePanelText } from './panels/rows';
import { CloseButton, PanelFrame } from './panels/shell';

interface ICmd {
  id: string;
  label: string;
  desc?: string;
  icon: LucideIcon;
  keys?: readonly string[];
  // More words that find it. The English ones work in every language.
  words?: string;
  off?: boolean;
  // A switch acts and leaves the list open, so its new state can be read.
  stay?: string;
  run: () => void;
}

interface IGroup {
  id: string;
  title: string;
  items: ICmd[];
}

type TText = ReturnType<typeof usePanelText>;

const THEMES: readonly TThemeChoice[] = ['auto', 'light', 'dark', 'oled'];
const CHIMES: readonly TChimeKind[] = ['two', 'bell', 'off'];
const FIVE_MIN = 300;
const MAX_FACES = 6;
const MAX_PAST = 5;

const miniClock = () => {
  window.dispatchEvent(new Event(PIP_EVENT));
};

function sessionItems(g: IGlance, p: TText, canMini: boolean): ICmd[] {
  const { t, a, st } = g;
  const live = isLive(st);
  const items: ICmd[] = [];
  if (isAwake(st)) items.push({ id: 'pause', label: t('dock.pause'), icon: Pause, keys: ['Space'], run: a.pause });
  else if (st === 'paused' || st === 'needsyou')
    items.push({ id: 'resume', label: t('dock.resume'), icon: Play, keys: ['Space'], run: a.resume });
  else if (st === 'blocked')
    items.push({
      id: 'fix',
      label: t('dock.fix'),
      icon: CircleHelp,
      keys: ['Space'],
      run: () => {
        a.open('help');
      },
    });
  if (live && !g.indef) {
    items.push(
      {
        id: 'add5',
        label: p('cmd.add', { dur: g.durLong(FIVE_MIN) }),
        icon: Plus,
        keys: ['+'],
        words: 'more extend',
        run: () => {
          a.extend(FIVE_MIN);
        },
      },
      {
        id: 'less5',
        label: p('cmd.less', { dur: g.durLong(FIVE_MIN) }),
        icon: Minus,
        keys: ['−'],
        words: 'less shorten',
        run: () => {
          a.shorten(FIVE_MIN);
        },
      },
    );
  }
  if (live) items.push({ id: 'stop', label: t('dock.stop'), icon: Square, words: 'end sleep', run: a.stop });
  if (g.canFullscreen)
    items.push({
      id: 'full',
      label: t(g.fullscreen ? 'dock.exitFull' : 'dock.full'),
      icon: Maximize,
      keys: ['⇧', 'F'],
      words: 'full screen',
      run: a.fullscreen,
    });
  if (canMini)
    items.push({
      id: 'mini',
      label: p('cmd.mini'),
      icon: PictureInPicture2,
      words: 'pip picture float',
      run: miniClock,
    });
  return items;
}

// While a session runs these are listed for their keys and cannot be chosen.
function beforeItems(g: IGlance, p: TText): ICmd[] {
  const off = isLive(g.st);
  return [
    {
      id: 'start',
      label: p('cmd.start'),
      icon: Play,
      keys: ['↵'],
      words: `keep awake ${g.t('pal.start')}`,
      off,
      run: g.a.start,
    },
    {
      id: 'length',
      label: p('cmd.length'),
      icon: Timer,
      keys: ['←', '→'],
      off,
      run: () => {
        // After the panel has given its room back, the end time takes the arrow keys.
        requestAnimationFrame(() => {
          g.root?.querySelector<HTMLElement>('[role="slider"]')?.focus();
        });
      },
    },
  ];
}

function placeItems(g: IGlance, p: TText): ICmd[] {
  const { t, a } = g;
  return [
    {
      id: 'mood',
      label: p('settings.mood'),
      icon: SwatchBook,
      words: 'mood look',
      run: () => {
        a.open('moods');
      },
    },
    {
      id: 'faces',
      label: t('top.faces'),
      icon: Clock,
      keys: ['F'],
      words: 'face clock gallery',
      run: () => {
        a.open('faces');
      },
    },
    {
      id: 'vibe',
      label: t('top.vibe'),
      icon: SunMedium,
      keys: ['V'],
      words: 'background light',
      run: () => {
        a.open('vibes');
      },
    },
    {
      id: 'sound',
      label: p('cmd.sound'),
      icon: Volume2,
      words: `sound noise mixer rain ${t('settings.ambient')}`,
      run: () => {
        a.open('sound');
      },
    },
    {
      id: 'studio',
      label: t('settings.studio'),
      icon: PaletteIcon,
      words: `studio colour color accent ${t('settings.studioD')}`,
      run: () => {
        a.open('studio');
      },
    },
    {
      id: 'recents',
      label: t('top.recents'),
      icon: History,
      keys: ['R'],
      words: `history presets week ${t('recents.presets')}`,
      run: () => {
        a.open('recents');
      },
    },
    {
      id: 'settings',
      label: t('top.settings'),
      icon: Settings2,
      keys: [','],
      words: 'settings options',
      run: () => {
        a.open('settings');
      },
    },
    {
      id: 'share',
      label: t('settings.share'),
      icon: Share,
      words: 'share link',
      run: () => {
        a.open('share');
      },
    },
    {
      id: 'language',
      label: t('settings.language'),
      icon: Globe,
      words: 'language deutsch español français português 日本語 中文 हिन्दी',
      run: () => {
        a.open('language');
      },
    },
    {
      id: 'help',
      label: p('settings.help'),
      icon: CircleHelp,
      words: `help fix battery problem ${p('settings.helpD')}`,
      run: () => {
        a.open('help');
      },
    },
    {
      id: 'feedback',
      label: t('settings.feedback'),
      icon: MessageSquare,
      words: 'feedback bug idea contact',
      run: () => {
        a.feedback();
      },
    },
    {
      id: 'extension',
      label: p('cmd.extension'),
      icon: Puzzle,
      words: 'extension chrome edge firefox add-on addon',
      run: () => {
        const href = localePath(g.lang, ROUTES.extension);
        // Leaving this page would end the session, so while one runs the page opens beside it.
        if (isLive(g.st)) window.open(href, '_blank', 'noopener');
        else window.location.assign(href);
      },
    },
  ];
}

function settingItems(g: IGlance, p: TText, mini: ReturnType<typeof useMiniSetting>): ICmd[] {
  const { t, a, settings } = g;
  const counted = readTelemetry();
  const toggle = (id: string, label: string, icon: LucideIcon, on: boolean, set: (on: boolean) => void): ICmd => ({
    id: `set-${id}`,
    label,
    desc: p(on ? 'settings.on' : 'settings.off'),
    icon,
    stay: `${label}, ${p(on ? 'settings.off' : 'settings.on')}`,
    run: () => {
      set(!on);
    },
  });
  const pick = (id: string, name: string, value: string, icon: LucideIcon, on: boolean, run: () => void): ICmd => {
    const label = p('cmd.pick', { name, value });
    return { id: `set-${id}`, label, icon, stay: label, run, ...(on ? { desc: p('cmd.now') } : {}) };
  };
  return [
    toggle('dim', t('settings.dim'), Moon, settings.dim, (dim) => {
      a.update({ dim });
    }),
    toggle('h12', t('settings.h12'), Clock, g.fmt === 12, (h12) => {
      a.update({ h12, clockSet: true });
    }),
    toggle('secs', p('settings.secs'), Timer, settings.secs, (secs) => {
      a.update({ secs });
    }),
    toggle('keep', t('settings.keep'), Eye, settings.keepControls, (keepControls) => {
      a.update({ keepControls });
    }),
    ...(mini.can
      ? [
          toggle('mini', mini.title, PictureInPicture2, settings.autoMini, (autoMini) => {
            a.update({ autoMini });
          }),
        ]
      : []),
    toggle('keys', p('settings.oneKeys'), Keyboard, settings.oneKeys, (oneKeys) => {
      a.update({ oneKeys });
    }),
    toggle('count', t('settings.count'), ChartNoAxesColumn, counted, setTelemetry),
    ...THEMES.map((k) =>
      pick(`theme-${k}`, t('settings.theme'), t(`settings.themes.${k}`), SunMedium, g.themeChoice === k, () => {
        a.setTheme(k);
      }),
    ),
    ...CHIMES.map((k) =>
      pick(`chime-${k}`, t('settings.chime'), t(`settings.chimes.${k}`), Bell, settings.chime === k, () => {
        a.update({ chime: k });
      }),
    ),
    ...(g.history.length
      ? [
          {
            id: 'set-clear',
            label: t('settings.clear'),
            desc: p('settings.sessions', { n: g.history.length }),
            icon: Trash2,
            words: 'clear history delete',
            run: () => {
              a.open('clear');
            },
          },
        ]
      : []),
  ];
}

function lookItems(g: IGlance, p: TText): ICmd[] {
  const { a } = g;
  return [
    ...FACE_IDS.map((face) => ({
      id: `face-${face}`,
      label: p('cmd.face', { face: g.faceName(face) }),
      words: `face ${face}`,
      icon: Clock,
      run: () => {
        a.setFace(face);
      },
    })),
    ...VIBES.map((vibe) => ({
      id: `vibe-${vibe}`,
      label: p('cmd.vibe', { vibe: g.t(`vibe.${vibe}.n`) }),
      words: `vibe ${vibe}`,
      icon: SunMedium,
      run: () => {
        a.setVibe(vibe);
      },
    })),
  ];
}

// Starts a session of this length, or gives the running one its new end.
function run(g: IGlance, totalSec: number, untilAt: number | null) {
  const end = untilAt === null ? null : untilAt - g.offset;
  g.a.setLength(totalSec, end);
  if (isLive(wake.getSnapshot().state)) return;
  if (end === null) wake.start(totalSec);
  else wake.until(end);
}

function untilItem(g: IGlance, p: TText, totalSec: number, untilAt: number): ICmd {
  return {
    id: 'until',
    label: p('cmd.until', { time: g.until(untilAt) }),
    desc: p('cmd.fromNow', { dur: g.dur(totalSec) }),
    icon: AlarmClock,
    run: () => {
      run(g, totalSec, untilAt);
    },
  };
}

function lengthItems(g: IGlance, p: TText, query: string, now: number, endsAt: number): ICmd[] {
  const read = readLength(query, now, g.lang, g.fmt);
  if (!read.ok) return [];
  const { totalSec, untilAt } = read;
  if (untilAt !== null) return [untilItem(g, p, totalSec, untilAt)];
  const dur = g.durLong(totalSec);
  const ends = p('cmd.awakeUntil', { time: g.until(now + totalSec * 1000) });
  const go = () => {
    run(g, totalSec, null);
  };
  if (!isLive(g.st)) return [{ id: 'for', label: p('cmd.for', { dur }), desc: ends, icon: Timer, run: go }];
  const change: ICmd = { id: 'change', label: p('cmd.change', { dur }), desc: ends, icon: Timer, run: go };
  if (g.indef) return [change];
  return [
    {
      id: 'add',
      label: p('cmd.add', { dur }),
      desc: p('cmd.awakeUntil', { time: g.until(endsAt + totalSec * 1000) }),
      icon: Plus,
      run: () => {
        g.a.extend(totalSec);
      },
    },
    change,
  ];
}

function pastItems(g: IGlance, p: TText, now: number): ICmd[] {
  const presets = g.presets.map((preset): ICmd => ({
    id: `preset-${preset.id}`,
    label: p('cmd.preset', { name: preset.label }),
    desc: preset.totalSec
      ? `${g.dur(preset.totalSec)} · ${p('presets.ends', { time: g.until(now + preset.totalSec * 1000) })}`
      : p('presets.noEnd'),
    icon: Play,
    words: `${g.faceName(preset.face)} ${g.t('recents.presets')}`,
    run: () => {
      g.a.applyPreset(preset);
    },
  }));
  const sessions = g.history.map((it): ICmd => {
    const diff = dayDiff(it.startedAt, now);
    const name = it.label || g.t('recents.untitled', { face: g.faceName(it.face) });
    const day =
      diff === 0
        ? p('history.today')
        : diff === 1
          ? p('history.yesterday')
          : dayDate(it.startedAt, g.lang, new Date(it.startedAt).getFullYear() !== new Date(now).getFullYear());
    return {
      id: `past-${it.id}`,
      label: `${name} · ${day}`,
      desc: g.dur(Math.max(60, it.awakeSec)),
      icon: History,
      run: () => {
        g.a.open('recents');
      },
    };
  });
  return [...presets, ...sessions];
}

function findIn(items: ICmd[], query: string, max = items.length): ICmd[] {
  return items.filter((c) => matches(query, `${c.label} ${c.desc ?? ''} ${c.words ?? ''}`)).slice(0, max);
}

// The next half hour at least an hour away, as an example that can be run.
function soon(now: number): number {
  const d = new Date(now + 3_600_000);
  d.setMinutes(d.getMinutes() <= 30 ? 30 : 60, 0, 0);
  return d.getTime();
}

function Item({ cmd, keys, onRun }: { cmd: ICmd; keys: boolean; onRun: (cmd: ICmd) => void }) {
  const Icon = cmd.icon;
  return (
    <CommandItem
      value={cmd.id}
      disabled={cmd.off ?? false}
      onSelect={() => {
        onRun(cmd);
      }}
      className="min-h-12"
    >
      <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
      <span className="min-w-0 flex-1">
        {cmd.label}
        {cmd.desc ? <span className="block type-small leading-[1.3] text-ink-2">{cmd.desc}</span> : null}
      </span>
      {keys && cmd.keys ? (
        <CommandShortcut className={cn(!cmd.off && 'text-ink')}>
          {cmd.keys.map((key) => (
            <Kbd key={key}>{key}</Kbd>
          ))}
        </CommandShortcut>
      ) : null}
    </CommandItem>
  );
}

function Commands() {
  const g = useGlance();
  const p = usePanelText();
  const id = useId();
  const mounted = useMounted();
  const [text, setText] = useState(carriedQuery);
  const [said, setSaid] = useState('');
  useEffect(() => {
    carryQuery('');
  }, []);
  const now = useTickValue((tick) => Math.floor(tick.now / 60_000)) * 60_000;
  const endsAt = useTickValue((tick) => Math.floor(tick.endsAt / 60_000)) * 60_000;
  const query = text.trim();
  const mini = useMiniSetting();

  const session = sessionItems(g, p, mounted && pipSupport() !== 'none');
  const before = beforeItems(g, p);
  const places = placeItems(g, p);
  const title = { session: g.t('pal.session'), goto: g.t('pal.goto'), recents: g.t('top.recents') };

  let groups: IGroup[];
  let count = 0;
  if (!query) {
    const live = isLive(g.st);
    groups = [
      { id: 'session', title: title.session, items: live ? session : [...before, ...session] },
      { id: 'goto', title: title.goto, items: places },
      { id: 'before', title: p('cmd.before'), items: live ? before : [] },
    ];
  } else {
    const lengths = lengthItems(g, p, query, now, endsAt);
    // The typed length already offers this, with its end time.
    const typed = new Set(lengths.map((c) => c.label));
    const actions = findIn(
      [...before.filter((c) => !c.off), ...session].filter((c) => !typed.has(c.label)),
      query,
    );
    groups = [
      { id: 'session', title: title.session, items: [...lengths, ...actions] },
      { id: 'goto', title: title.goto, items: findIn(places, query) },
      { id: 'look', title: p('settings.group.look'), items: findIn(lookItems(g, p), query, MAX_FACES) },
      { id: 'settings', title: g.t('top.settings'), items: findIn(settingItems(g, p, mini), query) },
      { id: 'recents', title: title.recents, items: findIn(pastItems(g, p, now), query, MAX_PAST) },
    ];
    count = groups.reduce((n, group) => n + group.items.length, 0);
    if (count === 0) {
      const at = soon(now);
      groups = [
        {
          id: 'try',
          title: p('cmd.try'),
          items: [
            untilItem(g, p, Math.round((at - now) / 1000), at),
            ...lookItems(g, p).filter((c) => c.id === 'face-moon'),
            ...settingItems(g, p, mini).filter((c) => c.id === 'set-dim'),
          ],
        },
      ];
    }
  }

  const act = (cmd: ICmd) => {
    if (cmd.stay) {
      setSaid(cmd.stay);
      cmd.run();
      return;
    }
    g.a.close();
    cmd.run();
  };

  return (
    <Command
      label={g.t('top.searchLabel')}
      shouldFilter={false}
      loop
      vimBindings={false}
      className="h-auto min-h-0 flex-1"
    >
      <div className="flex-none px-(--pad) pt-2 pb-1">
        <CommandInput
          value={text}
          onValueChange={(value) => {
            setText(value);
            setSaid('');
          }}
          placeholder={p('cmd.placeholder')}
          data-autofocus=""
          enterKeyHint="go"
          aria-describedby={`${id}-count`}
          onKeyDown={(e) => {
            if (e.key !== 'Escape' || !text) return;
            e.preventDefault();
            setText('');
          }}
          wrapperClassName="h-14 rounded-control border-[1.5px] border-edge ps-4 pe-1.5 focus-within:border-ink focus-within:outline-3 focus-within:outline-ink"
          className="focus-visible:outline-none"
        >
          {text ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label={p('clearSearch')}
              onClick={(e) => {
                setText('');
                e.currentTarget.parentElement?.querySelector('input')?.focus();
              }}
            >
              <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
            </Button>
          ) : null}
        </CommandInput>
      </div>
      <div id={`${id}-count`} role="status" className="flex-none px-(--pad)">
        {!query ? null : count > 0 ? (
          <p className="m-0 mt-2 type-small">{p('cmd.count', { n: count, q: query })}</p>
        ) : (
          <div className="pt-5 pb-2">
            <p className="m-0 type-lead [overflow-wrap:anywhere]">{p('cmd.none', { q: query })}</p>
            <p className="m-0 text-ink-2">{p('cmd.noneD')}</p>
          </div>
        )}
      </div>
      <span role="status" className="sr-only">
        {said}
      </span>
      <CommandList label={p('settings.commands')} className="overscroll-contain px-[calc(var(--pad)-12px)] pt-0 pb-6">
        {groups.map((group) =>
          group.items.length ? (
            <CommandGroup key={group.id} value={group.id} heading={group.title}>
              {group.items.map((cmd) => (
                <Item key={cmd.id} cmd={cmd} keys={g.settings.oneKeys} onRun={act} />
              ))}
            </CommandGroup>
          ) : null,
        )}
      </CommandList>
      {g.phone ? null : (
        <div className="flex flex-none flex-wrap gap-x-5 gap-y-2 border-t border-line px-(--pad) py-3 type-small text-ink-2">
          <span className="inline-flex items-center gap-1">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> {g.t('pal.move')}
          </span>
          <span className="inline-flex items-center gap-1">
            <Kbd>↵</Kbd> {g.t('pal.run')}
          </span>
          <span className="inline-flex items-center gap-1">
            <Kbd>Esc</Kbd> {p(text ? 'cmd.clear' : 'cmd.close')}
          </span>
        </div>
      )}
    </Command>
  );
}

export function Palette() {
  const g = useGlance();
  const title = g.t('top.searchLabel');
  const header = (
    <div className="flex items-start gap-2 pt-3.5 pr-3 pb-1.5 pl-(--pad)">
      <h2
        data-panel-title=""
        tabIndex={-1}
        className="m-0 flex min-h-11 min-w-0 flex-1 items-center type-lead leading-tight outline-none"
      >
        {title}
      </h2>
      <CloseButton label={g.t('panel.close')} className="flex-none" />
    </div>
  );
  return (
    <PanelFrame open={g.panel === 'palette'} label={title} onClose={() => g.a.close()} header={header}>
      <Commands />
    </PanelFrame>
  );
}
