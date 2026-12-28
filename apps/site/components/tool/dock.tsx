'use client';

import { Clock, Maximize, Minimize, Pause, PictureInPicture2, Play, Square, Video } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { TimeLine } from '@/components/daylight/day-line';
import { PIP_EVENT } from '@/components/pip/pip-launcher';
import { Button } from '@/components/ui/button';
import { useMounted } from '@/lib/surfaces/hooks';
import { pipSupport } from '@/lib/surfaces/pip';
import type { TWakeState } from '@/lib/wake';
import { useGlance, useTickValue } from './context';
import { stepped } from './fit';
import { warmPanels } from './panels/lazy';

const ADDS = [
  [300, 5, 'unit.min'],
  [900, 15, 'unit.min'],
  [3600, 1, 'unit.hour'],
] as const;

export const NO_LINE: readonly TWakeState[] = ['blocked', 'unsupported'];

// The running line: when it began, how far it is, when it ends. It steps with the light.
export function RunLine() {
  const g = useGlance();
  const t = useTranslations('tool.daylight.timer');
  const p = useTickValue((tick) => stepped(tick.passed, tick.span, g.step));
  const end = useTickValue((tick) => (g.indef ? '' : g.until(tick.endsAt)));
  const start = g.time((g.startedAt ?? 0) + g.offset);
  if (g.indef)
    return (
      <p className="m-0 min-h-7 text-center">
        <b className="font-semibold">
          {g.st === 'running' || g.st === 'fallback' ? t('since', { time: start }) : t('startedAt', { time: start })}
        </b>{' '}
        <span className="text-ink-2">· {g.t('set.noEnd')}</span>
      </p>
    );
  return <TimeLine p={p} state={g.st} start={start} end={g.st === 'paused' ? t('resumeEnd', { time: end }) : end} />;
}

function StopButton() {
  const g = useGlance();
  return (
    <Button variant="secondary" size="md" onClick={() => g.a.stop()} aria-label={g.t('dock.stopAria')}>
      <Square className="fill-current" aria-hidden="true" />
      {g.t('dock.stop')}
    </Button>
  );
}

// Add time, pause and stop, and the three ways to look at the clock. The same places in every running state.
export function RunControls() {
  const g = useGlance();
  const { t } = g;
  const tt = useTranslations('tool.daylight.timer');
  const mounted = useMounted();
  const canMini = mounted && pipSupport() !== 'none';
  const paused = g.st === 'paused';
  const name = g.faceName(g.face);
  return (
    <>
      <div role="group" aria-label={t('dock.addTime')} className="tm-adds">
        {ADDS.map(([sec, n, unit]) => (
          <Button
            key={sec}
            variant="secondary"
            size="md"
            aria-label={t('dock.addAria', { dur: g.durLong(sec) })}
            onClick={() => g.a.extend(sec)}
            className="min-w-0"
          >
            {t('dock.add', { n, unit: t(unit) })}
          </Button>
        ))}
      </div>
      <div className="tm-go">
        <Button size="md" onClick={() => (paused ? g.a.resume() : g.a.pause())}>
          {paused ? (
            <Play className="fill-current" aria-hidden="true" />
          ) : (
            <Pause className="fill-current" aria-hidden="true" />
          )}
          {t(paused ? 'dock.resume' : 'dock.pause')}
        </Button>
        <StopButton />
      </div>
      <div className="tm-looks">
        <Button
          variant="ghost"
          onClick={() => g.a.open('faces')}
          onPointerEnter={warmPanels}
          onFocus={warmPanels}
          aria-label={t('dock.faceAria', { face: name })}
          aria-expanded={g.panel === 'faces'}
        >
          <Clock strokeWidth={1.75} aria-hidden="true" />
          <span>{name}</span>
        </Button>
        {canMini ? (
          <Button variant="ghost" onClick={() => window.dispatchEvent(new Event(PIP_EVENT))}>
            <PictureInPicture2 strokeWidth={1.75} aria-hidden="true" />
            <span>{tt('mini')}</span>
          </Button>
        ) : null}
        {g.canFullscreen ? (
          <Button
            variant="ghost"
            onClick={() => g.a.fullscreen()}
            aria-keyshortcuts={g.settings.oneKeys ? 'Shift+F' : undefined}
          >
            {g.fullscreen ? (
              <Minimize strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Maximize strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>{t(g.fullscreen ? 'dock.exitFull' : 'dock.full')}</span>
          </Button>
        ) : null}
      </div>
    </>
  );
}

// Not awake: the cause in one line, never the status words again, and the one way on.
export function Why() {
  const g = useGlance();
  const { st, t } = g;
  const tt = useTranslations('tool.daylight.timer');
  const text = st === 'needsyou' ? tt('why.tap') : st === 'unsupported' ? tt('why.none') : tt(`why.${g.reason}`);
  return (
    <>
      <p className="m-0">{text}</p>
      <div className="tm-why-go">
        {st === 'needsyou' ? (
          <Button size="md" onClick={() => g.a.resume()}>
            <Play className="fill-current" aria-hidden="true" />
            {t('dock.resume')}
          </Button>
        ) : st === 'unsupported' ? (
          <Button size="md" onClick={() => g.a.useFallback()}>
            <Video strokeWidth={1.75} aria-hidden="true" />
            {t('dock.video')}
          </Button>
        ) : (
          <Button size="md" onClick={() => g.a.open('help')} onPointerEnter={warmPanels} onFocus={warmPanels}>
            {t('dock.fix')}
          </Button>
        )}
        {st === 'unsupported' ? null : <StopButton />}
      </div>
    </>
  );
}
