import { STAGE_ID } from '@/lib/tool/stage-id';
import { toolUi, type TPanel } from '@/lib/tool/ui';

let was: TPanel = 'none';
let from: HTMLElement | null = null;
let held = false;

// The control that had focus when a panel was asked for. It is read as the panel changes, before anything is drawn,
// because the panel takes focus as soon as it is there.
toolUi.subscribe(() => {
  const now = toolUi.get().panel;
  if (now === was) return;
  if (now !== 'none') {
    const el = document.activeElement;
    const outside = el instanceof HTMLElement && el !== document.body && !el.closest('[data-panel]');
    if (outside) from = el;
    else if (was === 'none') from = null;
    if (was === 'none') held = false;
  }
  was = now;
});

// The placeholder shown while the panels' code loads came in already, so the panel that follows it does not come in again.
export function holdPlace() {
  held = true;
}

export const placeHeld = (): boolean => held;

export function returnFocus(root: HTMLElement | null) {
  if (toolUi.get().panel !== 'none') return;
  const to = from?.isConnected ? from : root?.querySelector<HTMLElement>(`#${STAGE_ID}`);
  to?.focus({ preventScroll: true });
}
