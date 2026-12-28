'use client';

import { useEffect, useRef } from 'react';
import { BASE_WIDE, keyMinutes } from '@/lib/tool/day-scale';
import type { TWakeState } from '@/lib/wake';
import { secondsUntil, type IGlance } from './context';
import { undoLast } from './overlays';

// Space and Enter belong to a focused control; on the stage they drive the session.
const CONTROLS =
  'button, a[href], [role="radio"], [role="tab"], [role="switch"], [role="slider"], [role="checkbox"], [role="option"]';

const FIVE_MIN = 300;

function typing(el: Element | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
}

const settable = (st: TWakeState): boolean => st === 'idle' || st === 'ended';

// The length five minutes away from the chosen one, or undefined where the arrows do nothing.
export function nextLength(key: string, totalSec: number, untilAt: number | null, now: number): number | undefined {
  if (key !== 'ArrowLeft' && key !== 'ArrowRight') return undefined;
  const sec = untilAt === null ? totalSec : secondsUntil(untilAt, now);
  const min = keyMinutes(key, sec === 0 ? null : Math.round(sec / 60), BASE_WIDE);
  return min === undefined ? undefined : (min ?? 0) * 60;
}

function space({ st, a }: IGlance) {
  if (st === 'blocked') a.open('help');
  else if (st === 'unsupported') a.useFallback();
  else a.toggle();
}

// The timer's keys. ⌘K / Ctrl K works anywhere, and Ctrl or ⌘ Z for as long as Undo shows. Single keys work only while
// the timer has focus, no panel is open and nothing is being typed, and they can be turned off in Settings (WCAG
// 2.1.4). With focus on the page itself, Space scrolls the story as usual.
export function useKeys(g: IGlance) {
  const ref = useRef(g);
  useEffect(() => {
    ref.current = g;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const cur = ref.current;
      const { a } = cur;
      const command = (e.metaKey || e.ctrlKey) && !e.altKey;
      const active = document.activeElement;
      if (command && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (cur.panel === 'palette') a.close();
        else a.open('palette');
        return;
      }
      if (command && !e.shiftKey && e.key.toLowerCase() === 'z' && !typing(active)) {
        if (undoLast()) e.preventDefault();
        return;
      }
      if (cur.panel !== 'none' || command || e.altKey || e.defaultPrevented || !cur.settings.oneKeys) return;
      if (typing(active)) return;
      if (!(active instanceof HTMLElement) || active === document.body || !cur.root?.contains(active)) return;
      const onControl = active.closest(CONTROLS) !== null;
      const onSlider = active.closest('[role="slider"], [role="radiogroup"]') !== null;
      const key = e.key;
      const letter = key.toLowerCase();
      const more = key === '+' || key === '=' || e.code === 'NumpadAdd';
      const less = key === '-' || key === '−' || e.code === 'NumpadSubtract';
      const arrow = more ? 'ArrowRight' : less ? 'ArrowLeft' : key;
      const length =
        settable(cur.st) && !onSlider ? nextLength(arrow, cur.settings.totalSec, cur.untilAt, Date.now()) : undefined;
      let handled = true;
      if (key === ' ' && !onControl) space(cur);
      else if (key === 'Enter' && !onControl && settable(cur.st)) a.start();
      else if (length !== undefined) a.setLength(length);
      else if (more) a.extend(FIVE_MIN);
      else if (less) a.shorten(FIVE_MIN);
      else if (letter === 'f' && e.shiftKey) a.fullscreen();
      else if (letter === 'f') a.open('faces');
      else if (letter === 'v') a.open('vibes');
      else if (letter === 'r') a.open('recents');
      else if (key === ',') a.open('settings');
      else if (key === '?') a.open('palette');
      else handled = false;
      if (handled) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
