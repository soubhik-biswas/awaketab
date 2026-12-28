'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

export interface IWallPanelProps {
  open: boolean;
  title: string;
  body: string;
  note?: string | null;
  onClose: () => void;
  children: ReactNode;
}

// A panel along the bottom of the wall. It takes its own room, so it never covers the clock, and it opens with focus
// on its first button.
export function WallPanel({ open, title, body, note, onClose, children }: IWallPanelProps) {
  const id = useId();
  const actions = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (open) actions.current?.querySelector('button')?.focus({ preventScroll: true });
  }, [open]);
  return (
    <div
      role="dialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-body`}
      data-open={open}
      className="wall-panel"
      onKeyDownCapture={(e) => {
        // The key that was held to unlock is still down and must not press the button that now has focus.
        if (e.repeat && (e.key === ' ' || e.key === 'Enter')) e.preventDefault();
        if (e.key === 'Escape') onClose();
      }}
    >
      <div>
        <h2 id={`${id}-title`} className="type-heading">
          {title}
        </h2>
        <p id={`${id}-body`} className="type-body">
          {body}
        </p>
        {note ? <p className="type-small text-ink-2">{note}</p> : null}
      </div>
      <div ref={actions} className="wall-act">
        {children}
      </div>
    </div>
  );
}
