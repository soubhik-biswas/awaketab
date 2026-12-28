'use client';

import { memo, useEffect, useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { isDrawerPanel } from '@/lib/tool/ui';
import { useGlance } from '../context';
import { PanelFrame } from './frame';
import { holdPlace } from './opener';

interface ILazyModule<T> {
  get: () => T | null;
  warm: () => void;
  subscribe: (cb: () => void) => () => void;
}

// Code that is fetched once, on first need. A fetch that fails (offline, a new deploy) is forgotten, so the next
// call tries again.
function lazyModule<T>(load: () => Promise<T>): ILazyModule<T> {
  let mod: T | null = null;
  let pending: Promise<void> | null = null;
  const subs = new Set<() => void>();
  return {
    get: () => mod,
    warm() {
      if (mod || pending) return;
      pending = load().then(
        (m) => {
          mod = m;
          for (const cb of subs) cb();
        },
        () => {
          pending = null;
        },
      );
    },
    subscribe(cb) {
      subs.add(cb);
      return () => {
        subs.delete(cb);
      };
    },
  };
}

const panels = lazyModule(() => import('./index'));
const palette = lazyModule(() => import('../palette'));

// The panels, the command palette and the libraries under them are not needed to start a session, so they load after
// the first paint: when the pointer or focus reaches a button that opens one, or once the browser is idle, whichever
// comes first.
export function warmPanels() {
  panels.warm();
  palette.warm();
}

const RETRY_MS = 3000;

function useLazy<T>(mod: ILazyModule<T>, wanted: boolean): T | null {
  const loaded = useSyncExternalStore(mod.subscribe, mod.get, () => null);
  useEffect(() => {
    if (loaded) return;
    if (wanted) {
      mod.warm();
      const id = setInterval(mod.warm, RETRY_MS);
      return () => clearInterval(id);
    }
    if (typeof requestIdleCallback === 'function') {
      const id = requestIdleCallback(mod.warm, { timeout: 4000 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(mod.warm, 1500);
    return () => clearTimeout(id);
  }, [mod, loaded, wanted]);
  return loaded;
}

// Stands where the panel will open, in the panel's own frame, for the moment its code is still on the way. Esc
// closes it, as it will the panel.
function Ghost({ label }: { label: string }) {
  const g = useGlance();
  useEffect(holdPlace, []);
  return <PanelFrame open busy label={label} onClose={g.a.close} />;
}

function PanelGhost() {
  const g = useGlance();
  const t = useTranslations('tool.daylight.mood');
  const mood = g.panel === 'moods' || g.panel === 'faces' || g.panel === 'vibes' || g.panel === 'sound';
  return <Ghost label={mood ? t('title') : g.t(`panel.${g.panel}.t`)} />;
}

export const LazyPanels = memo(function LazyPanels() {
  const g = useGlance();
  const open = isDrawerPanel(g.panel);
  const mod = useLazy(panels, open);
  if (mod) return <mod.Panels />;
  return open ? <PanelGhost /> : null;
});

export const LazyPalette = memo(function LazyPalette() {
  const g = useGlance();
  const open = g.panel === 'palette';
  const mod = useLazy(palette, open);
  if (mod) return <mod.Palette />;
  return open ? <Ghost label={g.t('top.searchLabel')} /> : null;
});
