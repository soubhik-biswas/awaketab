'use client';

import { useState, type ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { MiniSetting, useMiniSetting } from '@/components/pip/mini-setting';
import { AccountCard } from '@/components/pro/account-card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { PRO_ENABLED } from '@/lib/features';
import { clockTime } from '@/lib/tool/clock';
import { readTelemetry, setTelemetry, type TChimeKind, type TThemeChoice } from '@/lib/tool/settings';
import { useSound } from '@/lib/tool/sound-mix';
import { sceneOf } from '@/lib/tool/sound-scenes';
import { useGlance, useTickValue } from '../context';
import { ClearDialog } from './clear';
import { carryQuery, matches } from './find';
import { GoRow, LANG_NAMES, LIST, SearchField, SegmentRow, SwitchRow, usePanelText } from './rows';

const THEMES: readonly TThemeChoice[] = ['auto', 'light', 'dark', 'oled'];
const CHIMES: readonly TChimeKind[] = ['two', 'bell', 'off'];
const FOLDS = ['clock', 'look', 'language', 'privacy', 'help'] as const;
const GROUPS = ['common', ...FOLDS] as const;

type TGroup = (typeof GROUPS)[number];

interface ISetting {
  id: string;
  group: TGroup;
  // Everything search looks in: the name, the description and the values.
  words: string;
  row: ReactNode;
}

const TEN_PM = new Date(2026, 0, 1, 22).getTime();

function useSettingRows(onClear: () => void): ISetting[] {
  const g = useGlance();
  const { t, settings, lang } = g;
  const { open, update, feedback, setTheme } = g.a;
  const p = usePanelText();
  const mini = useMiniSetting();
  const { mix } = useSound();
  const minute = useTickValue((tick) => Math.floor(tick.now / 60_000)) * 60_000;
  // Read when the panel opens, so an answer just given to "Count this visit?" shows here too.
  const [counted, setCounted] = useState(readTelemetry);
  const sessions = g.history.length;

  const toggle = (
    id: string,
    group: TGroup,
    title: string,
    desc: string,
    checked: boolean,
    onChange: (on: boolean) => void,
  ): ISetting => ({
    id,
    group,
    words: `${title} ${desc}`,
    row: <SwitchRow key={id} title={title} desc={desc} checked={checked} onChange={onChange} />,
  });
  const link = (
    id: string,
    group: TGroup,
    title: string,
    desc: string,
    go: () => void,
    value?: string,
    disabled = false,
  ): ISetting => ({
    id,
    group,
    words: `${title} ${desc} ${value ?? ''}`,
    row: <GoRow key={id} title={title} desc={desc} go={go} value={value} disabled={disabled} />,
  });

  const themes = THEMES.map((k) => [k, t(`settings.themes.${k}`)] as const);
  const chimes = CHIMES.map((k) => [k, t(`settings.chimes.${k}`)] as const);
  const sound = settings.ambientOn ? t(`sound.mix.${sceneOf(mix) ?? 'custom'}`) : p('settings.off');

  return [
    {
      id: 'theme',
      group: 'common',
      words: [t('settings.theme'), ...themes.map(([, name]) => name)].join(' '),
      row: (
        <SegmentRow
          key="theme"
          title={t('settings.theme')}
          value={g.themeChoice}
          options={themes}
          onChange={setTheme}
        />
      ),
    },
    {
      id: 'chime',
      group: 'common',
      words: [t('settings.chime'), t('settings.chimeD'), ...chimes.map(([, name]) => name)].join(' '),
      row: (
        <SegmentRow
          key="chime"
          title={t('settings.chime')}
          desc={t('settings.chimeD')}
          value={settings.chime}
          options={chimes}
          onChange={(chime) => {
            update({ chime });
          }}
        />
      ),
    },
    toggle('keep', 'common', t('settings.keep'), p('settings.keepD'), settings.keepControls, (keepControls) => {
      update({ keepControls });
    }),
    { id: 'mini', group: 'common', words: `${mini.title} ${mini.desc}`, row: <MiniSetting key="mini" /> },
    toggle(
      'h12',
      'clock',
      t('settings.h12'),
      p('settings.h12D', { a: clockTime(minute, lang, 12), b: clockTime(minute, lang, 24) }),
      g.fmt === 12,
      (h12) => {
        update({ h12, clockSet: true });
      },
    ),
    toggle('secs', 'clock', p('settings.secs'), p('settings.secsD', { min: g.dur(2280) }), settings.secs, (secs) => {
      update({ secs });
    }),
    toggle('dim', 'clock', t('settings.dim'), p('settings.dimD', { time: g.time(TEN_PM) }), settings.dim, (dim) => {
      update({ dim });
    }),
    link(
      'mood',
      'look',
      p('settings.mood'),
      p('settings.moodD'),
      () => {
        open('moods');
      },
      g.faceName(settings.face),
    ),
    link('studio', 'look', t('settings.studio'), t('settings.studioD'), () => {
      open('studio');
    }),
    link(
      'sound',
      'look',
      t('settings.ambient'),
      p('settings.soundD'),
      () => {
        open('sound');
      },
      sound,
    ),
    link(
      'language',
      'language',
      t('settings.language'),
      p('settings.languageD'),
      () => {
        open('language');
      },
      LANG_NAMES[lang],
    ),
    link('share', 'privacy', t('settings.share'), t('settings.shareD'), () => {
      open('share');
    }),
    toggle('count', 'privacy', t('settings.count'), t('settings.countD'), counted, (on) => {
      setTelemetry(on);
      setCounted(on);
    }),
    link(
      'clear',
      'privacy',
      t('settings.clear'),
      t('settings.clearD'),
      onClear,
      sessions ? p('settings.sessions', { n: sessions }) : p('settings.empty'),
      sessions === 0,
    ),
    link('help', 'help', p('settings.help'), p('settings.helpD'), () => {
      open('help');
    }),
    link('commands', 'help', p('settings.commands'), p('settings.commandsD'), () => {
      open('palette');
    }),
    toggle('keys', 'help', p('settings.oneKeys'), p('settings.oneKeysD'), settings.oneKeys, (oneKeys) => {
      update({ oneKeys });
    }),
    link('feedback', 'help', t('settings.feedback'), t('settings.feedbackD'), () => {
      feedback();
    }),
  ];
}

function useGroupNow(): Record<(typeof FOLDS)[number], string> {
  const g = useGlance();
  const { t, settings } = g;
  const p = usePanelText();
  const { mix } = useSound();
  // Read again on each visit: the switch inside the group shows its own change at once.
  const counted = readTelemetry();
  return {
    clock: [p(g.fmt === 12 ? 'now.h12' : 'now.h24'), ...(settings.dim ? [p('now.dim')] : [])].join(' · '),
    look: [
      g.faceName(settings.face),
      t(`vibe.${settings.vibe}.n`),
      settings.ambientOn ? t(`sound.mix.${sceneOf(mix) ?? 'custom'}`) : p('now.silent'),
    ].join(' · '),
    language: LANG_NAMES[g.lang],
    privacy: p(counted ? 'now.counted' : 'now.notCounted'),
    help: p('now.help'),
  };
}

function Found({ query, rows }: { query: string; rows: ISetting[] }) {
  const g = useGlance();
  const p = usePanelText();
  const found = rows.filter((row) => matches(query, `${row.words} ${p(`settings.group.${row.group}`)}`));
  const groups = GROUPS.map((group) => [group, found.filter((row) => row.group === group)] as const);
  return (
    <>
      <p role="status" className={found.length ? 'm-0 my-3 type-small' : 'm-0 mt-6 mb-2 type-lead'}>
        {found.length ? p('settings.found', { n: found.length, q: query }) : p('settings.none', { q: query })}
      </p>
      {groups.map(([group, list]) =>
        list.length ? (
          <section key={group}>
            <h3 className="m-0 mt-4 mb-1 type-small font-semibold text-ink-2">{p(`settings.group.${group}`)}</h3>
            <div className={LIST}>{list.map((row) => row.row)}</div>
          </section>
        ) : null,
      )}
      <Button
        variant="secondary"
        className="mt-6 h-auto min-h-11 w-full py-2 leading-tight whitespace-normal"
        onClick={() => {
          carryQuery(query);
          g.a.open('palette');
        }}
      >
        {p('settings.everywhere')}
        <ArrowRight className="size-5" strokeWidth={1.75} aria-hidden="true" />
      </Button>
    </>
  );
}

export function SettingsPanel() {
  const p = usePanelText();
  const g = useGlance();
  const [text, setText] = useState('');
  const [clearing, setClearing] = useState(false);
  const rows = useSettingRows(() => {
    setClearing(true);
  });
  const now = useGroupNow();
  const query = text.trim();
  const of = (group: TGroup) => rows.filter((row) => row.group === group).map((row) => row.row);
  return (
    <>
      <SearchField label={p('settings.find')} value={text} onChange={setText} />
      {query ? (
        <Found query={query} rows={rows} />
      ) : (
        <>
          <section aria-label={p('settings.group.common')} className={`mt-3 ${LIST}`}>
            {of('common')}
          </section>
          <Accordion type="multiple" className="mt-2">
            {FOLDS.map((group) => (
              <AccordionItem key={group} value={group} className="first:border-t-2 first:border-ink">
                <AccordionTrigger className="py-2 type-body leading-[1.35] font-semibold">
                  <span className="min-w-0 flex-1">
                    {p(`settings.group.${group}`)}
                    <span className="mt-0.5 block type-small leading-[1.35] font-normal text-ink-2">{now[group]}</span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className={`pb-4 ${LIST}`}>{of(group)}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          {PRO_ENABLED ? <AccountCard /> : null}
          <p className="m-0 mt-4 type-small text-ink-2">{g.t('panel.settings.d')}</p>
        </>
      )}
      <ClearDialog open={clearing} onOpenChange={setClearing} />
    </>
  );
}
