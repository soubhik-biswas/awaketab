import type { TPresetId } from '@awaketab/core';
import { surfaceLight, type ISurfaceView } from '@/lib/surfaces/session';
import { WIDGET_ACTION, WIDGET_SYNC } from '@/lib/surfaces/widget-protocol';

interface IWidgetPreset {
  preset: TPresetId;
  sec: number;
}

// The presets a widget tap may start; the widgets offer the first, one hour.
export const WIDGET_PRESETS: readonly IWidgetPreset[] = [
  { preset: 'p60', sec: 3600 },
  { preset: 'p45', sec: 2700 },
  { preset: 'p30', sec: 1800 },
];

const QUICK: TPresetId = 'p60';

export type TWidgetAction =
  | { action: 'extend' }
  | { action: 'stop' }
  | { action: 'resume' }
  | { action: 'open' }
  | { action: 'preset'; preset: TPresetId };

type TWidgetVerb = TWidgetAction['action'];
type TWidgetState = 'ready' | 'awake' | 'paused' | 'tap' | 'blocked';

interface IWidgetButton {
  title: string;
  verb: TWidgetVerb;
  // Read by the service worker for the verb "preset" only.
  preset: TPresetId;
}

// One flat record for the three templates in public/widgets, which only show or hide what is in it.
export interface IWidgetData {
  state: TWidgetState;
  // The status words, and what stands beside them: "Awake", "until 12:26 PM".
  status: string;
  side: string;
  // Whole minutes only: the system redraws a widget now and then, so seconds would be false.
  time: string;
  short: string;
  note: string;
  // Names of the drawn pictures; "" hides the picture.
  sign: string;
  light: string;
  line: string;
  main: IWidgetButton;
  second: IWidgetButton;
  quick: IWidgetButton;
}

export interface IWidgetStrings {
  status: string;
  side: string;
  // "38 min left" and "38 min".
  left: string;
  short: string;
  noEnd: string;
  canSleep: string;
  hour: string;
  would: string;
  start: string;
  quick: string;
  other: string;
  extend: string;
  resume: string;
  stop: string;
  fix: string;
}

function widgetState(view: Pick<ISurfaceView, 'label'>): TWidgetState {
  switch (view.label) {
    case 'awake':
    case 'fallback':
    case 'starting':
      return 'awake';
    case 'paused':
      return 'paused';
    case 'hidden':
    case 'needsyou':
      return 'tap';
    case 'blocked':
      return 'blocked';
    default:
      return 'ready';
  }
}

const SIGN: Record<ISurfaceView['label'], string> = {
  awake: 'awake',
  fallback: 'video',
  starting: 'ready',
  paused: 'paused',
  hidden: 'tap',
  needsyou: 'tap',
  blocked: 'blocked',
  unsupported: 'ready',
  ended: 'ended',
  idle: 'ready',
};

// Which tenth of the session the pictures show. The light has a picture for no end as well.
function widgetPictures(view: ISurfaceView): Pick<IWidgetData, 'light' | 'line' | 'sign'> {
  const state = widgetState(view);
  const tenth = Math.round(Math.max(0, surfaceLight(view, 60).p) * 10);
  const sign = SIGN[view.label];
  if (state === 'ready') return { sign, light: 'ready', line: '' };
  if (state === 'blocked') return { sign, light: 'none', line: '' };
  const drawn = view.awake ? 'awake' : 'paused';
  if (view.indef) return { sign, light: `${drawn}-open`, line: '' };
  return { sign, light: `${drawn}-${tenth}`, line: `${drawn}-${tenth}` };
}

// What the installed app's widgets (large, small, quick start) show, from the same reading as the mini clock.
export function widgetData(view: ISurfaceView, s: IWidgetStrings): IWidgetData {
  const state = widgetState(view);
  const button = (title: string, verb: TWidgetVerb): IWidgetButton => ({ title, verb, preset: QUICK });
  const start = button(s.start, 'preset');
  const open = button(s.other, 'open');
  const stop = button(s.stop, 'stop');
  const resume = button(s.resume, 'resume');
  const fix = button(s.fix, 'open');
  const buttons: Record<TWidgetState, Pick<IWidgetData, 'main' | 'second' | 'quick'>> = {
    ready: { main: start, second: open, quick: button(s.quick, 'preset') },
    awake: { main: view.canExtend ? button(s.extend, 'extend') : open, second: stop, quick: stop },
    paused: { main: resume, second: stop, quick: resume },
    tap: { main: resume, second: stop, quick: resume },
    blocked: { main: fix, second: stop, quick: fix },
  };
  const counting = state === 'awake' || state === 'paused' || state === 'tap';
  return {
    state,
    status: s.status,
    side: state === 'paused' ? s.canSleep : s.side,
    time: counting ? (view.indef ? s.noEnd : s.left) : state === 'ready' ? s.hour : '',
    short: counting ? (view.indef ? s.noEnd : s.short) : '',
    note: state === 'ready' ? s.would : '',
    ...widgetPictures(view),
    ...buttons[state],
  };
}

export function readWidgetAction(data: unknown): TWidgetAction | null {
  if (!data || typeof data !== 'object') return null;
  const m = data as Record<string, unknown>;
  if (m.type !== WIDGET_ACTION) return null;
  if (m.action === 'extend' || m.action === 'stop' || m.action === 'resume' || m.action === 'open') {
    return { action: m.action };
  }
  if (m.action === 'preset' && WIDGET_PRESETS.some((p) => p.preset === m.preset)) {
    return { action: 'preset', preset: m.preset as TPresetId };
  }
  return null;
}

export function presetSeconds(preset: TPresetId): number | null {
  return WIDGET_PRESETS.find((p) => p.preset === preset)?.sec ?? null;
}

export function postWidgetData(
  data: IWidgetData,
  nav: Partial<Pick<Navigator, 'serviceWorker'>> | undefined = typeof navigator === 'undefined' ? undefined : navigator,
): void {
  const sw = nav?.serviceWorker?.controller;
  sw?.postMessage({ type: WIDGET_SYNC, data });
}
