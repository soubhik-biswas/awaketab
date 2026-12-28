'use client';

import type { ReactNode } from 'react';
import { Info, Play, Plus } from 'lucide-react';
import { Sign } from '@/components/daylight/sign';
import { Face } from '@/components/face';
import { Button } from '@/components/ui/button';
import { LOCALE_META } from '@/i18n/locales';
import { dayDate, dayDiff, weekDays, weekStart } from '@/lib/tool/clock';
import { glanceFace } from '@/lib/tool/collections';
import { groupByDay, sampleHistory, weekOf, type IHistoryDay, type IHistoryItem } from '@/lib/tool/history';
import { SAMPLE_PRESETS, savePreset, type IPreset } from '@/lib/tool/presets';
import type { TToolLang } from '@/lib/tool/strings';
import { cn } from '@/lib/utils';
import { elapsedSec, isAwake, isLive, wake } from '@/lib/wake';
import { useGlance, useTickValue, type IGlance } from '../context';
import { showExtended, showNote } from '../overlays';
import { LIST, PanelHeading, ROW, ROW_PRESS, RowText, usePanelText } from './rows';

const DAYS = [0, 1, 2, 3, 4, 5, 6] as const;

function datePart(ms: number, lang: TToolLang, options: Intl.DateTimeFormatOptions): string {
  const tag = lang === 'en' ? 'en-GB' : LOCALE_META[lang].htmlLang;
  return new Intl.DateTimeFormat(tag, options).format(new Date(ms));
}

function Week({ now, items }: { now: number; items: ReadonlyArray<Pick<IHistoryItem, 'startedAt' | 'awakeSec'>> }) {
  const g = useGlance();
  const p = usePanelText();
  const week = weekOf(items, now);
  const empty = week.totalSec === 0;
  const top = Math.max(...week.sec, 1);
  const names = weekDays(g.lang);
  const monday = weekStart(now);
  const say = (day: number, sec: number): string => {
    if (day > week.today) return p('week.later');
    if (sec === 0) return p('week.none');
    return day === week.today ? p('week.soFar', { dur: g.durLong(sec) }) : g.durLong(sec);
  };
  return (
    <section aria-label={p('week.title')}>
      {empty ? (
        <>
          <h3 className="m-0 type-subhead">{p('week.title')}</h3>
          <p className="m-0 text-ink-2">{p('week.empty')}</p>
        </>
      ) : (
        <>
          <h3 className="m-0 type-heading">
            {p.rich('week.total', {
              dur: g.dur(week.totalSec),
              small: (words) => <span className="type-body">{words}</span>,
            })}
          </h3>
          <p className="m-0 text-ink-2">
            {week.run ? p('week.run', { days: week.days, run: week.run }) : p('week.days', { days: week.days })}
          </p>
        </>
      )}
      <ul className="m-0 mt-4 grid list-none grid-cols-7 gap-2 p-0">
        {DAYS.map((day) => {
          const sec = week.sec[day] ?? 0;
          const today = day === week.today;
          const noon = new Date(monday);
          noon.setDate(noon.getDate() + day);
          return (
            <li
              key={day}
              className={cn('grid gap-2 text-center type-caption text-ink-2', today && 'font-bold text-ink')}
            >
              <span aria-hidden="true" className="flex h-22 items-end border-b-2 border-edge">
                <span
                  className={cn('block w-full rounded-t-[4px]', today ? 'bg-ink' : 'bg-ink-2')}
                  style={{ height: sec > 0 ? `max(3px, ${(sec / top) * 100}%)` : 0 }}
                />
              </span>
              <span aria-hidden="true" className="[overflow-wrap:anywhere]">
                {today ? p('week.today') : datePart(noon.getTime(), g.lang, { weekday: 'short' })}
              </span>
              <span className="sr-only">{`${names[day] ?? ''}, ${say(day, sec)}`}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function PresetRow({ preset, now, onStart }: { preset: IPreset; now: number; onStart: () => void }) {
  const g = useGlance();
  const p = usePanelText();
  const facts = [
    preset.totalSec ? g.dur(preset.totalSec) : g.t('set.noEndCap'),
    g.faceName(preset.face),
    ...(preset.vibe ? [g.t(`vibe.${preset.vibe}.n`)] : []),
  ];
  return (
    <li>
      <button
        type="button"
        onClick={onStart}
        className={cn(ROW, ROW_PRESS, 'min-h-21 gap-3 border-0 bg-transparent pe-3')}
      >
        <span aria-hidden="true" className="flex w-21 flex-none justify-center">
          <Face
            face={glanceFace(preset.face)}
            theme={g.faceTheme}
            state="running"
            remain={2292}
            total={3600}
            nowSec={39828}
            size={84}
            bare
            motion="off"
          />
        </span>
        <RowText
          title={preset.label}
          desc={
            <>
              <span className="block">{facts.join(' · ')}</span>
              <span className="block">
                {preset.totalSec
                  ? p('presets.ends', { time: g.until(now + preset.totalSec * 1000) })
                  : p('presets.noEnd')}
              </span>
            </>
          }
        />
        <Play className="size-[18px] flex-none" fill="currentColor" strokeWidth={1.75} aria-hidden="true" />
      </button>
    </li>
  );
}

function Presets({ now, presets }: { now: number; presets: IPreset[] }) {
  const g = useGlance();
  const p = usePanelText();
  const { settings } = g;
  const save = () => {
    const saved = savePreset({
      label: settings.label.trim() || p('presets.name', { n: g.presets.length + 1 }),
      totalSec: g.total,
      face: settings.face,
      chime: settings.chime !== 'off',
      vibe: settings.vibe,
    });
    showNote(g.t('recents.saved', { name: saved.label }));
  };
  const start = (preset: IPreset) => {
    const before = wake.getSnapshot();
    const { face, vibe } = settings;
    g.a.applyPreset(preset);
    if (!isAwake(before.state)) return;
    const ends = preset.totalSec
      ? p('presets.replaced', { name: preset.label, time: g.until(now + preset.totalSec * 1000) })
      : p('presets.replacedNoEnd', { name: preset.label });
    showExtended(ends, g.t('toast.undo'), () => {
      g.a.update({ face, vibe });
      wake.setLength(before.totalSec);
      if (before.endsAt !== null) wake.until(before.endsAt, false);
    });
  };
  if (presets.length === 0) {
    const setup = [
      g.total ? g.dur(g.total) : g.t('set.noEndCap'),
      g.faceName(settings.face),
      g.t(`vibe.${settings.vibe}.n`),
    ];
    return (
      <>
        <PanelHeading>{g.t('recents.presets')}</PanelHeading>
        <div className="rounded-control border-[1.5px] border-dashed border-edge p-4">
          <p className="m-0 font-semibold">{g.t('recents.emptyH')}</p>
          <p className="m-0 text-ink-2">{p('presets.empty')}</p>
          <Button
            variant="secondary"
            onClick={save}
            className="mt-3 h-auto min-h-11 max-w-full py-2 leading-tight whitespace-normal"
          >
            <Plus className="size-5" strokeWidth={1.75} aria-hidden="true" />
            {p('presets.saveSetup', { setup: setup.join(' · ') })}
          </Button>
        </div>
      </>
    );
  }
  return (
    <>
      <PanelHeading
        side={
          <Button variant="ghost" onClick={save}>
            <Plus className="size-5" strokeWidth={1.75} aria-hidden="true" />
            {p('presets.save')}
          </Button>
        }
      >
        {g.t('recents.presets')}
      </PanelHeading>
      <ul className={cn('m-0 list-none p-0', LIST)}>
        {presets.map((preset) => (
          <PresetRow
            key={preset.id}
            preset={preset}
            now={now}
            onStart={() => {
              start(preset);
            }}
          />
        ))}
      </ul>
    </>
  );
}

function PastRow({ name, when, side }: { name: string; when: string; side: ReactNode }) {
  return (
    <li className={ROW}>
      <RowText title={name} desc={when} />
      {side}
    </li>
  );
}

function liveWord(g: IGlance): string {
  if (g.st === 'starting') return g.t('set.starting');
  if (isAwake(g.st)) return g.t('tab.awake');
  return g.t(g.st === 'paused' ? 'tab.paused' : 'tab.blocked');
}

function ThisSession({ startedAt }: { startedAt: number }) {
  const g = useGlance();
  const p = usePanelText();
  return (
    <PastRow
      name={g.t('recents.this')}
      when={p('history.sinceThen', { from: g.time(startedAt) })}
      side={
        <span className="inline-flex min-h-7 flex-none items-center gap-[7px] rounded-key bg-well px-2.5 type-small font-semibold [--hole:var(--well)] dark:shadow-[inset_0_0_0_1.5px_var(--line)]">
          <Sign state={g.st} />
          {liveWord(g)}
        </span>
      }
    />
  );
}

function dayHead(g: IGlance, p: ReturnType<typeof usePanelText>, at: number, now: number): [string, string | null] {
  const diff = dayDiff(at, now);
  const full = dayDate(at, g.lang, new Date(at).getFullYear() !== new Date(now).getFullYear());
  if (diff <= 0) return [p('history.today'), full];
  if (diff === 1) return [p('history.yesterday'), full];
  if (diff < 7)
    return [datePart(at, g.lang, { weekday: 'long' }), datePart(at, g.lang, { day: 'numeric', month: 'long' })];
  return [full, null];
}

function History({ now, items }: { now: number; items: IHistoryItem[] }) {
  const g = useGlance();
  const p = usePanelText();
  const live = isLive(g.st) && g.startedAt !== null;
  const past = groupByDay(items);
  const first = past[0];
  const days: IHistoryDay[] =
    live && !(first && dayDiff(first.at, now) === 0) ? [{ key: 'live', at: now, items: [] }, ...past] : past;
  if (days.length === 0) {
    return (
      <>
        <PanelHeading>{g.t('recents.history')}</PanelHeading>
        <p className="m-0 text-ink-2">{p('history.empty')}</p>
      </>
    );
  }
  return (
    <>
      {days.map((day, i) => {
        const [title, date] = dayHead(g, p, day.at, now);
        return (
          <section key={day.key}>
            <PanelHeading side={date ? <span className="type-small text-ink-2">{date}</span> : null}>
              {title}
            </PanelHeading>
            <ul className={cn('m-0 list-none p-0', LIST)}>
              {i === 0 && live && g.startedAt !== null ? <ThisSession startedAt={g.startedAt} /> : null}
              {day.items.map((it) => (
                <PastRow
                  key={it.id}
                  name={it.label || g.t('recents.untitled', { face: g.faceName(it.face) })}
                  when={p('history.span', { from: g.time(it.startedAt), to: g.time(it.endedAt) })}
                  side={
                    <span className="flex-none text-end type-small text-ink-2">{g.dur(Math.max(60, it.awakeSec))}</span>
                  }
                />
              ))}
            </ul>
          </section>
        );
      })}
      <p className="m-0 mt-4 flex gap-2 type-small text-ink-2">
        <Info className="mt-0.5 size-[18px] flex-none" strokeWidth={1.75} aria-hidden="true" />
        {p('history.note')}
      </p>
    </>
  );
}

export function RecentsPanel() {
  const g = useGlance();
  const { ui, startedAt } = g;
  const now = useTickValue((tick) => Math.floor(tick.now / 60_000)) * 60_000;
  const awake = useTickValue((tick) => (isAwake(tick.snap.state) ? Math.floor(elapsedSec(tick.snap) / 60) * 60 : 0));
  const items = ui.qa.empty ? [] : ui.qa.samples && g.history.length === 0 ? sampleHistory(now) : g.history;
  const presets = ui.qa.empty ? [] : ui.qa.samples && g.presets.length === 0 ? SAMPLE_PRESETS : g.presets;
  const counted = startedAt !== null && awake > 0 ? [...items, { startedAt, awakeSec: awake }] : items;
  return (
    <>
      <Week now={now} items={counted} />
      <Presets now={now} presets={presets} />
      <History now={now} items={items} />
    </>
  );
}
