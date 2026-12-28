'use client';

import { useId, useRef, type ReactNode } from 'react';
import { Check, Play, RotateCw, Shuffle, Square, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { endPreview, playSound, previewAmbient, useSoundState } from '@/lib/tool/sound';
import { LAYERS, setLayer, setMaster, setMix, SILENCE, useSound, type TLayer, type TMix } from '@/lib/tool/sound-mix';
import { GROUPS, SCENES, sceneOf, shuffleMix, type TScene } from '@/lib/tool/sound-scenes';
import { cn } from '@/lib/utils';
import { isAwake, isLive } from '@/lib/wake';
import { useGlance } from '../context';
import { HelpLine, useMoveFocus } from './mood-kit';
import { PanelHeading } from './rows';

const SCENE_ORDER: readonly TScene[] = ['rainy', 'focus', 'fire', 'train', 'ocean', 'keys', 'storm', 'night'];
// Where a sound starts when it joins the mix.
const NEW_LEVEL = 40;

function Level({
  label,
  name,
  value,
  onChange,
  children,
}: {
  label: string;
  // What the slider is called when its label alone does not say it.
  name?: string;
  value: number;
  onChange: (value: number) => void;
  children?: ReactNode;
}) {
  const t = useTranslations('tool.daylight.mood');
  return (
    <div
      className={cn(
        'grid min-h-13 items-center',
        children
          ? 'grid-cols-[88px_minmax(0,1fr)_44px_44px] min-[1200px]:grid-cols-[124px_minmax(0,1fr)_44px_44px]'
          : 'grid-cols-[88px_minmax(0,1fr)_44px] min-[1200px]:grid-cols-[124px_minmax(0,1fr)_44px]',
      )}
    >
      <span className="min-w-0 pe-2 type-small leading-tight font-semibold hyphens-auto [overflow-wrap:anywhere]">
        {label}
      </span>
      <Slider
        value={[value]}
        onValueChange={([next]) => {
          if (next !== undefined) onChange(next);
        }}
        step={5}
        aria-label={name ?? label}
        aria-valuetext={t('percent', { n: value })}
      />
      <span aria-hidden="true" className="text-end type-small text-ink-2 tabular-nums">
        {value}%
      </span>
      {children}
    </div>
  );
}

// What the status line says. Every state the browser can put the sound in has its own words.
type TSay = 'off' | 'none' | 'failed' | 'tap' | 'starting' | 'playing' | 'listen' | 'paused' | 'ready';

export function SoundPanel() {
  const g = useGlance();
  const { t: tg, st } = g;
  const t = useTranslations('tool.daylight.mood');
  const { mix, master } = useSound();
  const heard = useSoundState();
  const root = useRef<HTMLDivElement>(null);
  const moveFocus = useMoveFocus(root);
  const id = useId();

  const on = g.settings.ambientOn;
  const awake = isAwake(st);
  const inMix = LAYERS.filter((k) => mix[k] > 0);
  const layers = on ? inMix : [];
  const scene = sceneOf(mix);

  const say = ((): TSay => {
    if (!on) return 'off';
    if (!inMix.length) return 'none';
    if (heard === 'failed' || heard === 'tap' || heard === 'starting') return heard;
    if (heard === 'playing') return awake || st === 'needsyou' ? 'playing' : 'listen';
    if (awake) return 'starting';
    return isLive(st) ? 'paused' : 'ready';
  })();

  // Away from a session a change plays for a few seconds, so it can be heard.
  const listen = (next: TMix) => {
    if (!awake) previewAmbient(next);
  };
  const play = (next: TMix) => {
    setMix(next);
    if (!on) g.a.update({ ambientOn: true });
    listen(next);
  };
  const level = (layer: TLayer, value: number) => {
    setLayer(layer, value);
    listen({ ...mix, [layer]: value });
  };
  const toggle = (layer: TLayer) => {
    if (!on) play({ ...SILENCE, [layer]: NEW_LEVEL });
    else level(layer, mix[layer] > 0 ? 0 : NEW_LEVEL);
  };

  const turnOff = (
    <Button
      variant="secondary"
      onClick={() => {
        g.a.update({ ambientOn: false });
        endPreview();
        moveFocus('[data-scenes] button');
      }}
    >
      <Square className="size-5 fill-current" strokeWidth={1.75} aria-hidden="true" />
      {t('sound.turnOff')}
    </Button>
  );
  const playButton = (label: string, retry: boolean, go: () => void) => {
    const Icon = retry ? RotateCw : Play;
    return (
      <Button variant="secondary" onClick={go}>
        <Icon className={cn('size-5', !retry && 'fill-current')} strokeWidth={1.75} aria-hidden="true" />
        {label}
      </Button>
    );
  };
  const button =
    say === 'tap'
      ? playButton(t('sound.play'), false, playSound)
      : say === 'failed'
        ? playButton(t('tryAgain'), true, playSound)
        : say === 'off'
          ? !scene && inMix.length
            ? playButton(t('sound.playMine'), false, () => {
                play(mix);
              })
            : null
          : turnOff;

  return (
    <div ref={root}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-4 pb-2">
        <div className="min-w-[150px] flex-1">
          <p className="m-0 type-lead leading-tight [overflow-wrap:anywhere]">
            {on ? tg(`sound.mix.${scene ?? 'custom'}`) : t('sound.isOff')}
          </p>
          <p role="status" className="m-0 mt-0.5 type-small text-ink-2">
            {t(`sound.say.${say}`)}
          </p>
        </div>
        {button}
      </div>
      {on ? <Level label={tg('sound.volume')} value={master} onChange={setMaster} /> : null}

      <PanelHeading
        side={
          <Button
            variant="ghost"
            onClick={() => {
              play(shuffleMix(mix));
            }}
            className="-me-3"
          >
            <Shuffle className="size-5" strokeWidth={1.75} aria-hidden="true" />
            {tg('sound.shuffle')}
          </Button>
        }
      >
        <span id={`${id}-scenes`}>{tg('sound.mixes')}</span>
      </PanelHeading>
      <ToggleGroup
        type="single"
        data-scenes=""
        value={on && scene ? scene : ''}
        onValueChange={(next) => {
          const hit = SCENES.find(([name]) => name === next);
          if (hit) play(hit[1]);
        }}
        aria-labelledby={`${id}-scenes`}
      >
        {SCENE_ORDER.map((name) => (
          <ToggleGroupItem key={name} value={name} className="h-auto max-w-full whitespace-normal">
            {on && scene === name ? <Check className="size-4" strokeWidth={2.5} aria-hidden="true" /> : null}
            {tg(`sound.mix.${name}`)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      {layers.length ? (
        <>
          <PanelHeading side={<span className="type-small text-ink-2">{t('sound.count', { n: layers.length })}</span>}>
            {t('sound.inMix')}
          </PanelHeading>
          <div className="divide-y divide-line">
            {layers.map((layer) => {
              const name = tg(`sound.${layer}`);
              return (
                <Level
                  key={layer}
                  label={name}
                  name={t('sound.level', { name })}
                  value={mix[layer]}
                  onChange={(value) => {
                    // The slider stops above nothing, so a row never goes away under the thumb.
                    level(layer, Math.max(5, value));
                  }}
                >
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t('sound.remove', { name })}
                    onClick={() => {
                      level(layer, 0);
                      moveFocus(`[data-layer="${layer}"]`);
                    }}
                  >
                    <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                </Level>
              );
            })}
          </div>
        </>
      ) : null}

      <PanelHeading>{t(layers.length ? 'sound.add' : 'sound.build')}</PanelHeading>
      {GROUPS.map(([group, keys]) => (
        <div key={group} className="pt-2 pb-3">
          <h4 id={`${id}-${group}`} className="m-0 mb-2 type-small font-semibold text-ink-2">
            {tg(`sound.group.${group}`)}
          </h4>
          <ToggleGroup
            type="multiple"
            value={keys.filter((k) => layers.includes(k))}
            onValueChange={(next) => {
              const layer = keys.find((k) => next.includes(k) !== layers.includes(k));
              if (layer) toggle(layer);
            }}
            aria-labelledby={`${id}-${group}`}
          >
            {keys.map((k) => (
              <ToggleGroupItem key={k} value={k} data-layer={k} className="h-auto max-w-full whitespace-normal">
                {layers.includes(k) ? <Check className="size-4" strokeWidth={2.5} aria-hidden="true" /> : null}
                {tg(`sound.${k}`)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      ))}
      <HelpLine>{t('sound.help')}</HelpLine>
    </div>
  );
}
