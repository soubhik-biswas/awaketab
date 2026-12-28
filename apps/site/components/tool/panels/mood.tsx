'use client';

import { useId, useRef, useState } from 'react';
import { Bookmark, Trash2, Undo2 } from 'lucide-react';
import { RadioGroup as Radio } from 'radix-ui';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RadioGroup } from '@/components/ui/radio-group';
import {
  chosenMood,
  deleteMood,
  markMood,
  MAX_MOOD_NAME,
  READY_MOODS,
  restoreMood,
  saveMood,
  useMoods,
  type ILook,
  type IMood,
  type TMoodPart,
} from '@/lib/tool/moods';
import { endPreview } from '@/lib/tool/sound';
import { setMix, useSound, type TMix } from '@/lib/tool/sound-mix';
import { sceneOf } from '@/lib/tool/sound-scenes';
import { cn } from '@/lib/utils';
import { useGlance } from '../context';
import { showNote } from '../overlays';
import { LEAD, StillFace, Tick, TILE_RING, useMoveFocus, usePicture, WallView } from './mood-kit';
import { PanelHeading } from './rows';

const PARTS = [
  ['face', 'faces'],
  ['vibe', 'vibes'],
  ['sound', 'sound'],
] as const;

const STRIP = cn(
  'relative flex min-h-[104px] w-full min-w-0 items-center gap-3 overflow-hidden rounded-control border-0 bg-transparent py-3 ps-5 pe-2 text-start text-ink',
  TILE_RING,
);
const STRIP_PRESS =
  'cursor-pointer data-[state=checked]:after:inset-ring-[3px] data-[state=checked]:after:inset-ring-ink data-[state=unchecked]:hover:after:inset-ring-2 data-[state=unchecked]:hover:after:inset-ring-edge';

function useNames() {
  const g = useGlance();
  const t = useTranslations('tool.daylight.mood');
  const sound = (mix: TMix | null) => (mix ? g.t(`sound.mix.${sceneOf(mix) ?? 'custom'}`) : t('noSound'));
  const part = (look: ILook, which: TMoodPart): string =>
    which === 'face' ? g.faceName(look.face) : which === 'vibe' ? g.t(`vibe.${look.vibe}.n`) : sound(look.sound);
  return { sound, part, mood: (mood: IMood) => mood.name ?? t(`name.${mood.id}`) };
}

function StripBody({ look, name, sub, on }: { look: ILook; name: string; sub: string; on: boolean }) {
  const picture = usePicture();
  return (
    <>
      <WallView vibe={look.vibe} />
      <span className="relative min-w-0 flex-1 [overflow-wrap:anywhere]">
        <span className="block type-subhead leading-tight">{name}</span>
        <span className="mt-0.5 block type-small">{sub}</span>
      </span>
      <span className="relative me-5 flex-none max-[359px]:me-2">
        <StillFace face={look.face} size={116} {...picture} />
      </span>
      {on ? <Tick /> : null}
    </>
  );
}

function Strip({ mood, on }: { mood: IMood; on: boolean }) {
  const names = useNames();
  return (
    <Radio.Item
      value={mood.id}
      data-mood={mood.id}
      aria-label={[names.mood(mood), ...PARTS.map(([part]) => names.part(mood, part))].join(', ')}
      className={cn(STRIP, STRIP_PRESS)}
    >
      <StripBody look={mood} name={names.mood(mood)} sub={names.sound(mood.sound)} on={on} />
    </Radio.Item>
  );
}

// The three parts of the mood that is on. Each one leads to the tab where it is changed.
function Parts({ look, changed }: { look: ILook; changed: readonly TMoodPart[] }) {
  const g = useGlance();
  const t = useTranslations('tool.daylight.mood');
  const names = useNames();
  return (
    <div role="group" aria-label={t('change')} className="mb-2 grid grid-cols-3">
      {PARTS.map(([part, tab]) => (
        <button
          key={part}
          type="button"
          onClick={() => {
            g.a.open(tab);
          }}
          className="flex min-h-15 min-w-0 cursor-pointer flex-col gap-0.5 border-0 border-line bg-transparent py-2 ps-3 pe-2 text-start leading-[1.3] text-ink transition-colors duration-quick ease-out not-first:border-s hover:bg-well"
        >
          <span className="type-small text-ink-2">{t(`tab.${tab}`)}</span>
          <span className="max-w-full type-body leading-[1.3] font-semibold underline decoration-[1.5px] underline-offset-4 [overflow-wrap:anywhere]">
            {names.part(look, part)}
          </span>
          {changed.includes(part) ? <span className="type-small">{t('changed')}</span> : null}
        </button>
      ))}
    </div>
  );
}

function SaveForm({
  start,
  onSave,
  onCancel,
}: {
  start: string;
  onSave: (name: string) => void;
  onCancel: () => void;
}) {
  const t = useTranslations('tool.daylight.mood');
  const id = useId();
  const [name, setName] = useState(start);
  const ready = name.trim() !== '';
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) onSave(name);
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        onCancel();
      }}
      className="mt-2 mb-4"
    >
      <label htmlFor={id} className="mb-1.5 block type-small font-semibold">
        {t('saveName')}
      </label>
      <Input
        id={id}
        data-mood-name=""
        value={name}
        maxLength={MAX_MOOD_NAME}
        autoComplete="off"
        onFocus={(e) => {
          e.currentTarget.select();
        }}
        onChange={(e) => {
          setName(e.target.value);
        }}
        className="h-11"
      />
      <div className="mt-2 flex flex-wrap gap-2">
        <Button type="submit" variant="secondary" disabled={!ready}>
          {t('save')}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t('cancel')}
        </Button>
      </div>
    </form>
  );
}

export function MoodsPanel() {
  const g = useGlance();
  const t = useTranslations('tool.daylight.mood');
  const names = useNames();
  const moods = useMoods();
  const { mix } = useSound();
  const { settings } = g;
  const [naming, setNaming] = useState(false);
  const [gone, setGone] = useState<{ mood: IMood; at: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const moveFocus = useMoveFocus(root);

  const now: ILook = { face: g.face, vibe: settings.vibe, sound: settings.ambientOn ? mix : null };
  const chosen = chosenMood(moods, now);
  const changed = chosen?.changed ?? [];
  const edited = changed.length > 0;
  const on = chosen && !edited ? chosen.mood.id : '';

  const choose = (mood: IMood) => {
    endPreview();
    if (mood.sound) setMix(mood.sound);
    g.a.update({ face: mood.face, vibe: mood.vibe, ambientOn: mood.sound !== null });
    markMood(mood.id);
    setNaming(false);
  };
  const chooseId = (id: string) => {
    const mood = [...READY_MOODS, ...moods.own].find((m) => m.id === id);
    if (mood) choose(mood);
  };
  const save = (name: string) => {
    const mood = saveMood(name, now);
    setNaming(false);
    setGone(null);
    showNote(t('saved', { name: mood.name ?? name }));
    moveFocus(`[data-mood="${mood.id}"]`);
  };
  const remove = (mood: IMood) => {
    setGone({ mood, at: deleteMood(mood.id) });
    moveFocus('[data-undo]');
  };

  const only = changed.length === 1 ? changed[0] : undefined;
  const backLabel =
    chosen && only && !(only === 'sound' && !chosen.mood.sound)
      ? t('putBack', { name: names.part(chosen.mood, only) })
      : t('putBackAll');

  const saveForm = (
    <SaveForm
      start={`${names.part(now, 'face')}, ${names.part(now, 'vibe')}`.slice(0, MAX_MOOD_NAME)}
      onSave={save}
      onCancel={() => {
        setNaming(false);
        moveFocus('[data-save]');
      }}
    />
  );
  const saveButton = (
    <Button
      variant="secondary"
      data-save=""
      onClick={() => {
        setNaming(true);
        moveFocus('[data-mood-name]');
      }}
    >
      <Bookmark className="size-5" strokeWidth={1.75} aria-hidden="true" />
      {t('saveAs')}
    </Button>
  );

  const list = edited ? READY_MOODS.filter((m) => m.id !== chosen?.mood.id) : READY_MOODS;
  const own = edited ? moods.own.filter((m) => m.id !== chosen?.mood.id) : moods.own;
  const goneAt = gone ? Math.min(gone.at, own.length) : -1;
  const goneRow = gone ? (
    <div
      key="gone"
      className="flex min-h-15 flex-wrap items-center justify-between gap-x-3 rounded-control border-[1.5px] border-dashed border-edge ps-5 pe-2"
    >
      <span className="min-w-0 type-small [overflow-wrap:anywhere]">
        {t('deleted', { name: names.mood(gone.mood) })}
      </span>
      <Button
        variant="ghost"
        data-undo=""
        onClick={() => {
          restoreMood(gone.mood, gone.at);
          setGone(null);
          moveFocus(`[data-mood="${gone.mood.id}"]`);
        }}
      >
        <Undo2 className="size-5" strokeWidth={1.75} aria-hidden="true" />
        {t('undo')}
      </Button>
    </div>
  ) : null;

  return (
    <div ref={root}>
      {edited && chosen ? (
        <div className="mt-2">
          <div className={cn(STRIP, 'after:inset-ring-[3px] after:inset-ring-ink')}>
            <StripBody look={now} name={names.mood(chosen.mood)} sub={t('changes', { n: changed.length })} on />
          </div>
          <Parts look={now} changed={changed} />
          {naming ? (
            saveForm
          ) : (
            <div className="mt-4 flex flex-wrap gap-2">
              {saveButton}
              <Button
                variant="ghost"
                onClick={() => {
                  choose(chosen.mood);
                  moveFocus(`[data-mood="${chosen.mood.id}"]`);
                }}
              >
                <Undo2 className="size-5" strokeWidth={1.75} aria-hidden="true" />
                {backLabel}
              </Button>
            </div>
          )}
          <PanelHeading>{t('others')}</PanelHeading>
        </div>
      ) : (
        <p className={LEAD}>{t('lead')}</p>
      )}
      <RadioGroup value={on} onValueChange={chooseId} aria-label={t('tab.moods')} className="gap-2">
        {list.map((mood) => (
          <div key={mood.id} className="min-w-0">
            <Strip mood={mood} on={mood.id === on} />
            {mood.id === on ? <Parts look={now} changed={changed} /> : null}
          </div>
        ))}
      </RadioGroup>
      {own.length || gone ? (
        <>
          <PanelHeading>{t('own')}</PanelHeading>
          <RadioGroup value={on} onValueChange={chooseId} aria-label={t('own')} className="gap-2">
            {own.map((mood, i) => (
              <div key={mood.id} className="contents">
                {i === goneAt ? goneRow : null}
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <Strip mood={mood} on={mood.id === on} />
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t('delete', { name: names.mood(mood) })}
                      onClick={() => {
                        remove(mood);
                      }}
                      className="-me-2 flex-none"
                    >
                      <Trash2 className="size-5" strokeWidth={1.75} aria-hidden="true" />
                    </Button>
                  </div>
                  {mood.id === on ? <Parts look={now} changed={changed} /> : null}
                </div>
              </div>
            ))}
            {goneAt === own.length ? goneRow : null}
          </RadioGroup>
        </>
      ) : null}
      {chosen ? null : (
        <div className="mt-6">
          <p className="m-0 mb-2 type-small text-ink-2">
            {t('nowOn')} {PARTS.map(([part]) => names.part(now, part)).join(' · ')}
          </p>
          {naming ? saveForm : saveButton}
        </div>
      )}
    </div>
  );
}
