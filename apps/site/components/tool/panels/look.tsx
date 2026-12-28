'use client';

import { useId, useState } from 'react';
import { BatteryLow, Check, Info, RotateCcw } from 'lucide-react';
import { RadioGroup as Radio } from 'radix-ui';
import { useTranslations } from 'next-intl';
import { RadioGroup } from '@/components/ui/radio-group';
import { Slider } from '@/components/ui/slider';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { pro, STUDIO_KEY, type IStudioSettings } from '@/lib/tool/pro';
import { VIBES, type TVibeMotion } from '@/lib/tool/settings';
import { isRecord } from '@/lib/tool/store';
import { cn } from '@/lib/utils';
import { useGlance } from '../context';
import { showNote } from '../overlays';
import { HelpLine, LEAD, Tick, TILE_RING, WallView } from './mood-kit';
import { PanelHeading } from './rows';
import { PanelFoot } from './shell';

const MOTIONS: readonly TVibeMotion[] = ['still', 'calm', 'lively'];

export function VibesPanel() {
  const g = useGlance();
  const { t: tg, settings } = g;
  const t = useTranslations('tool.daylight.mood');
  const id = useId();
  // The device holds the light still; the person's own choice is kept and comes back.
  const held = g.still && settings.motion !== 'still';
  return (
    <>
      <p className={LEAD}>{t('vibe.lead')}</p>
      <RadioGroup
        value={settings.vibe}
        onValueChange={(next) => {
          const vibe = VIBES.find((v) => v === next);
          if (vibe) g.a.setVibe(vibe);
        }}
        aria-label={t('tab.vibes')}
        className="grid-cols-2 gap-x-3 gap-y-4"
      >
        {VIBES.map((vibe) => (
          <Radio.Item
            key={vibe}
            value={vibe}
            aria-labelledby={`${id}-${vibe}`}
            aria-describedby={`${id}-${vibe}-d`}
            className="group/vibe grid min-w-0 cursor-pointer content-start gap-2 rounded-control border-0 bg-transparent p-0 text-start text-ink"
          >
            <span
              className={cn(
                'relative block h-[104px] overflow-hidden rounded-control',
                TILE_RING,
                'group-data-[state=checked]/vibe:after:inset-ring-[3px] group-data-[state=checked]/vibe:after:inset-ring-ink group-data-[state=unchecked]/vibe:group-hover/vibe:after:inset-ring-2 group-data-[state=unchecked]/vibe:group-hover/vibe:after:inset-ring-edge',
              )}
            >
              <WallView vibe={vibe} p={0.34} />
              {settings.vibe === vibe ? <Tick /> : null}
            </span>
            <span className="min-w-0 leading-[1.35] [overflow-wrap:anywhere]">
              <span id={`${id}-${vibe}`} className="block type-body leading-[1.35] font-semibold">
                {tg(`vibe.${vibe}.n`)}
              </span>
              <span id={`${id}-${vibe}-d`} className="block type-small leading-[1.35] text-ink-2">
                {t(`vibe.${vibe}`)}
              </span>
            </span>
          </Radio.Item>
        ))}
      </RadioGroup>
      <PanelHeading>
        <span id={`${id}-motion`}>{tg('vibes.motion')}</span>
      </PanelHeading>
      <ToggleGroup
        type="single"
        variant="segment"
        value={held ? 'still' : settings.motion}
        onValueChange={(next) => {
          const motion = MOTIONS.find((m) => m === next);
          if (motion) g.a.setMotion(motion);
        }}
        aria-labelledby={`${id}-motion`}
        aria-describedby={`${id}-help`}
        className="w-full"
      >
        {MOTIONS.map((motion) => (
          <ToggleGroupItem key={motion} value={motion} className="h-auto px-2 leading-tight whitespace-normal">
            {tg(`vibes.${motion}`)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div id={`${id}-help`}>
        <HelpLine icon={held ? BatteryLow : Info} live>
          {held ? t('vibe.held', { motion: tg(`vibes.${settings.motion}`) }) : t('vibe.help')}
        </HelpLine>
      </div>
    </>
  );
}

const SWATCHES = ['#3DF58E', '#B8F25A', '#FFB547', '#7CBBFF', '#C1B1FE', '#FF8FB1', '#FF6A3D'] as const;
const [VOLT] = SWATCHES;
const DEFAULT_GLOW = 70;
const PLAIN: IStudioSettings = { lamp: '', glow: DEFAULT_GLOW };

// What this device keeps, so the panel can tell whether anything has changed since.
function savedLook(): IStudioSettings {
  try {
    const raw = JSON.parse(localStorage.getItem(STUDIO_KEY) ?? 'null') as unknown;
    if (!isRecord(raw)) return PLAIN;
    const lamp = SWATCHES.find((color) => color === raw.lamp) ?? '';
    return { lamp, glow: typeof raw.glow === 'number' ? raw.glow : DEFAULT_GLOW };
  } catch {
    return PLAIN;
  }
}

const sameLook = (a: IStudioSettings, b: IStudioSettings) => (a.lamp || VOLT) === (b.lamp || VOLT) && a.glow === b.glow;

// Face studio is free: an accent for any face and the strength of the light. Status colours never change.
export function StudioPanel() {
  const g = useGlance();
  const { t: tg } = g;
  const t = useTranslations('tool.daylight.mood');
  const id = useId();
  const { studio } = g.pro;
  const [saved, setSaved] = useState(savedLook);
  const lamp = studio.lamp || VOLT;
  const at = SWATCHES.findIndex((color) => color === lamp);
  return (
    <>
      <p className={LEAD}>{t('studio.lead')}</p>
      <PanelHeading side={at < 0 ? null : <span className="type-small">{tg(`studio.swatch${at}`)}</span>}>
        <span id={`${id}-accent`}>{tg('studio.accent')}</span>
      </PanelHeading>
      <RadioGroup
        value={lamp}
        onValueChange={(next) => {
          const color = SWATCHES.find((c) => c === next);
          if (color) pro.setStudio({ lamp: color === VOLT ? '' : color });
        }}
        orientation="horizontal"
        aria-labelledby={`${id}-accent`}
        className="flex flex-wrap gap-1"
      >
        {SWATCHES.map((color, i) => (
          <Radio.Item
            key={color}
            value={color}
            aria-label={tg(`studio.swatch${i}`)}
            className="grid size-11 flex-none cursor-pointer place-items-center rounded-full border-4 border-sheet p-0 text-ink inset-ring-[1.5px] inset-ring-edge transition-shadow duration-quick ease-out hover:inset-ring-ink data-[state=checked]:ring-3 data-[state=checked]:ring-ink dark:text-on-ink"
            style={{ backgroundColor: color, backgroundClip: 'padding-box' }}
          >
            {color === lamp ? <Check className="size-5" strokeWidth={3} aria-hidden="true" /> : null}
          </Radio.Item>
        ))}
      </RadioGroup>
      <PanelHeading side={<span className="type-small tabular-nums">{studio.glow}%</span>}>
        <span id={`${id}-glow`}>{t('studio.glow')}</span>
      </PanelHeading>
      <Slider
        value={[studio.glow]}
        onValueChange={([glow]) => {
          if (glow !== undefined) pro.setStudio({ glow });
        }}
        step={5}
        aria-labelledby={`${id}-glow`}
        aria-valuetext={t('percent', { n: studio.glow })}
      />
      <div aria-hidden="true" className="flex justify-between gap-4 type-small text-ink-2">
        <span>{t('studio.softer')}</span>
        <span>{t('studio.stronger')}</span>
      </div>
      <HelpLine>{t('studio.help')}</HelpLine>
      <PanelFoot
        secondary={{
          label: t('studio.reset'),
          icon: RotateCcw,
          disabled: sameLook(studio, PLAIN) && sameLook(saved, PLAIN),
          go: () => {
            pro.setStudio(PLAIN);
            pro.saveStudio();
            setSaved(PLAIN);
          },
        }}
        primary={{
          label: tg('studio.save'),
          disabled: sameLook(studio, saved),
          go: () => {
            pro.saveStudio();
            showNote(t('studio.saved'));
            g.a.close();
          },
        }}
      />
    </>
  );
}
