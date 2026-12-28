'use client';

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import type { TPanel } from '@/lib/tool/ui';
import { cn } from '@/lib/utils';
import { useGlance } from '../context';
import { PANEL_EDGE, panelBox, TAB_BAR_H } from '../layout';
import { placeHeld, returnFocus } from './opener';

// A little longer than the 220 ms a panel takes to leave.
const EXIT_MS = 260;
const LOW = 480;

// Stays true while the panel leaves, so the way out can be seen.
function useStay(open: boolean): boolean {
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);
  useEffect(() => {
    if (open) return;
    const id = setTimeout(() => {
      setShown(false);
    }, EXIT_MS);
    return () => {
      clearTimeout(id);
    };
  }, [open]);
  return shown;
}

// A sheet can be pulled down by its top. The buttons in it still work, and a short pull goes back.
function useDrag(onClose: () => void) {
  const sheet = useRef<HTMLDivElement>(null);
  const grab = useRef<{ y: number; t: number } | null>(null);
  const release = (e: PointerEvent, cancelled: boolean) => {
    const el = sheet.current;
    const start = grab.current;
    grab.current = null;
    if (!el || !start) return;
    const dy = e.clientY - start.y;
    const speed = dy / Math.max(1, performance.now() - start.t);
    el.style.transition = '';
    el.style.translate = '';
    if (!cancelled && (dy > el.offsetHeight / 4 || (dy > 40 && speed > 0.5))) onClose();
  };
  const handlers = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0 || (e.target as HTMLElement).closest('button, a, input')) return;
      grab.current = { y: e.clientY, t: performance.now() };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const el = sheet.current;
      if (!el || !grab.current) return;
      el.style.transition = 'none';
      el.style.translate = `0 ${Math.max(0, e.clientY - grab.current.y)}px`;
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      release(e, false);
    },
    onPointerCancel: (e: PointerEvent<HTMLElement>) => {
      release(e, true);
    },
  };
  return { sheet, handlers };
}

interface IPanelFrameProps {
  open: boolean;
  label: string;
  onClose: () => void;
  children?: ReactNode;
  // On a phone the sheet is dragged by this part.
  header?: ReactNode;
  busy?: boolean;
}

// Where every panel stands: beside the clock from 600 px, and on a phone a sheet above the tab bar. The timer behind it
// keeps working, so it is a dialog that does not take the page over. Its side padding is --pad.
export function PanelFrame(props: IPanelFrameProps) {
  const shown = useStay(props.open);
  return shown ? <Frame {...props} /> : null;
}

function Frame({ open, label, onClose, children, header, busy }: IPanelFrameProps) {
  const g = useGlance();
  const { W, H, root } = g;
  const [panel, setPanel] = useState<TPanel>(g.panel);
  if (open && g.panel !== 'none' && g.panel !== panel) setPanel(g.panel);
  const [enters] = useState(() => !placeHeld());
  const { sheet, handlers } = useDrag(onClose);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const el = sheet.current;
    if (!open || !el) return;
    if (!el.contains(document.activeElement)) {
      const find = (part: string) => el.querySelector<HTMLElement>(part);
      (find('[data-autofocus]') ?? find('[data-panel-title]') ?? el).focus({ preventScroll: true });
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing) return;
      e.preventDefault();
      close.current();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      const active = document.activeElement;
      if (!active || active === document.body || el.contains(active)) returnFocus(root);
    };
  }, [open, root, sheet]);

  const box = panelBox(panel, W, H);
  if (!box) return null;
  const phone = box.kind === 'sheet';
  const edge = W < 1200 ? 20 : PANEL_EDGE;
  const place: CSSProperties = phone
    ? { insetInline: 0, bottom: `calc(${TAB_BAR_H}px + env(safe-area-inset-bottom, 0px))`, height: box.size }
    : { top: H < LOW ? 12 : g.topH + 4, insetInlineEnd: edge, bottom: edge, width: Math.min(box.size, W - 2 * edge) };
  return (
    <div
      className={cn(
        'pointer-events-none absolute z-(--z-panel)',
        // The sheet comes up from behind the tab bar, never over it.
        phone && '[clip-path:inset(-80px_0_0)]',
      )}
      style={place}
    >
      <div
        ref={sheet}
        data-slot="sheet-content"
        data-panel={panel}
        data-state={open ? 'open' : 'closed'}
        role="dialog"
        aria-label={label}
        aria-busy={busy || undefined}
        inert={!open}
        tabIndex={-1}
        className={cn(
          'pointer-events-auto flex size-full flex-col overflow-hidden bg-sheet text-ink shadow-e3 outline-none [--hole:var(--sheet)]',
          'transition-[opacity,translate] duration-panel ease-out data-[state=closed]:duration-quick',
          phone
            ? 'rounded-t-sheet [--pad:20px] data-[state=closed]:translate-y-full'
            : 'rounded-panel [--pad:24px] data-[state=closed]:translate-x-6 data-[state=closed]:opacity-0',
          enters && (phone ? 'starting:translate-y-full' : 'starting:translate-x-6 starting:opacity-0'),
        )}
      >
        <div className={cn('flex-none', phone && 'touch-none select-none')} {...(phone ? handlers : {})}>
          {phone ? (
            <span aria-hidden="true" className="mx-auto mt-2 -mb-1 block h-[5px] w-11 rounded-full bg-line" />
          ) : null}
          {header}
        </div>
        {children}
      </div>
    </div>
  );
}
