'use client';

import { memo, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import { toastActionClasses } from '@/components/ui/sonner';
import { useGlance } from './context';
import { EASE } from './kit';

const SHOWN_MS = 5000;

interface IShort {
  id: number;
  // One place for each kind: adding time twice changes the words instead of showing a second message.
  kind: 'extended' | 'note' | 'stopped';
  text: string;
  undoLabel?: string;
  undo?: () => void;
  // Runs when the message goes without Undo.
  done?: () => void;
}

let short: IShort | null = null;
let count = 0;
const subs = new Set<() => void>();
const subscribe = (cb: () => void) => {
  subs.add(cb);
  return () => {
    subs.delete(cb);
  };
};
const read = () => short;
const none = () => null;

function put(next: IShort | null, undone = false) {
  const was = short;
  short = next;
  for (const cb of subs) cb();
  if (!undone) was?.done?.();
}

function show(message: Omit<IShort, 'id'>) {
  count += 1;
  put({ ...message, id: count });
}

export function showNote(text: string) {
  show({ kind: 'note', text });
}

export function showExtended(text: string, undoLabel: string, undo: () => void) {
  show({ kind: 'extended', text, undoLabel, undo });
}

export function showStopped(text: string, undoLabel: string, undo: () => void, done: () => void) {
  show({ kind: 'stopped', text, undoLabel, undo, done });
}

// Takes a message away at once, as its five seconds would.
export function clearShort(kind?: IShort['kind']) {
  if (short && (!kind || short.kind === kind)) put(null);
}

// Ctrl or ⌘ Z does what the Undo button does, for as long as it shows.
export function undoLast(): boolean {
  const undo = short?.undo;
  if (!undo) return false;
  put(null, true);
  undo();
  return true;
}

export const useShortMessage = (): IShort | null => useSyncExternalStore(subscribe, read, none);

// Five seconds, but never away from under a pointer or the keyboard.
function useLeave(message: IShort | null) {
  const held = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const id = message?.id;
  const [arm] = useState(() => () => {
    clearTimeout(timer.current);
    if (short && !held.current) timer.current = setTimeout(() => put(null), SHOWN_MS);
  });
  useEffect(() => {
    if (id === undefined) held.current = false;
    arm();
    return () => clearTimeout(timer.current);
  }, [id, arm]);
  const hold = (on: boolean) => () => {
    held.current = on;
    arm();
  };
  return { onPointerEnter: hold(true), onPointerLeave: hold(false), onFocus: hold(true), onBlur: hold(false) };
}

// Added time is spoken by the tool's announcer, so only the other messages are spoken here.
export const ShortMessage = memo(function ShortMessage() {
  const message = useShortMessage();
  const hold = useLeave(message);
  return (
    <>
      <AnimatePresence>
        {message ? (
          <m.div
            key={message.kind}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: EASE }}
            data-slot="short-message"
            className="tm-short"
            {...hold}
          >
            <span className="min-w-0 flex-1 py-2 pe-3">{message.text}</span>
            {message.undo ? (
              <button
                type="button"
                onClick={undoLast}
                aria-keyshortcuts="Control+Z Meta+Z"
                className={toastActionClasses}
              >
                {message.undoLabel}
              </button>
            ) : null}
          </m.div>
        ) : null}
      </AnimatePresence>
      <span role="status" className="sr-only">
        {message && message.kind !== 'extended' ? message.text : ''}
      </span>
    </>
  );
});

// While the controls rest, one button as large as the timer brings them back, so a tap never lands on a hidden one.
export const ControlsCatcher = memo(function ControlsCatcher() {
  const g = useGlance();
  if (!g.hidden) return null;
  return (
    <button
      type="button"
      onClick={() => g.a.showControls()}
      aria-label={g.t('hint.show')}
      className="absolute inset-0 z-(--z-message) cursor-none border-0 bg-transparent p-0"
    />
  );
});
