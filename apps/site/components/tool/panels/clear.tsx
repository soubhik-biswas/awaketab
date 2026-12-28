'use client';

import { useId, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { clearHistory } from '@/lib/tool/history';
import { STAGE_ID } from '@/lib/tool/stage-id';
import { cn } from '@/lib/utils';
import { useGlance } from '../context';
import { showNote } from '../overlays';
import { usePanelText } from './rows';

const WORD = 'CLEAR';
const ACTION = 'h-auto min-h-14 min-w-0 px-3 py-2 leading-[1.15] whitespace-normal';

// It stands where the panel is: at the side from 600 px, at the bottom on a phone, so the clock stays in view.
const PLACE = cn(
  'inset-x-3! top-auto! bottom-3! w-auto! max-w-none! translate-x-0! translate-y-0! gap-0! rounded-panel! p-7! [--hole:var(--sheet)]',
  'min-[600px]:start-auto! min-[600px]:end-5! min-[600px]:top-1/2! min-[600px]:bottom-auto! min-[600px]:w-[400px]! min-[600px]:-translate-y-1/2!',
  'min-[1200px]:end-8! min-[1200px]:w-[460px]!',
);

export function ClearDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const g = useGlance();
  const p = usePanelText();
  const id = useId();
  const [text, setText] = useState('');
  const cleared = useRef(false);
  const n = g.history.length;
  const ok = text.trim().toUpperCase() === WORD;
  const change = (next: boolean) => {
    setText('');
    onOpenChange(next);
  };
  const clear = () => {
    if (!ok) return;
    cleared.current = true;
    clearHistory();
    change(false);
    g.a.close();
    showNote(g.t('clear.done'));
  };
  return (
    <AlertDialog open={open} onOpenChange={change}>
      <AlertDialogContent
        className={PLACE}
        onCloseAutoFocus={(e) => {
          if (!cleared.current) return;
          // The panel has closed as well, so its button cannot take focus back.
          cleared.current = false;
          e.preventDefault();
          g.root?.querySelector<HTMLElement>(`#${STAGE_ID}`)?.focus({ preventScroll: true });
        }}
      >
        <AlertDialogTitle className="m-0 mb-2 type-lead leading-tight">{g.t('clear.h', { n })}</AlertDialogTitle>
        <AlertDialogDescription className="m-0 type-body text-ink">{p('clear.d')}</AlertDialogDescription>
        <label htmlFor={`${id}-word`} className="mt-4 mb-1.5 block type-small font-semibold">
          {g.t('clear.type')}
        </label>
        <Input
          id={`${id}-word`}
          type="text"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) clear();
          }}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-describedby={`${id}-help`}
          className="h-14"
        />
        <p id={`${id}-help`} role="status" className="m-0 mt-1.5 min-h-[22px] type-small text-ink-2">
          {ok ? p('clear.match') : g.t('clear.note')}
        </p>
        <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(148px,1fr))] gap-2">
          <AlertDialogCancel variant="secondary" size="md" className={ACTION}>
            {g.t('clear.keep')}
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            size="md"
            disabled={!ok}
            className={ACTION}
            onClick={(e) => {
              e.preventDefault();
              clear();
            }}
          >
            <Trash2 className="size-5" strokeWidth={1.75} aria-hidden="true" />
            {g.t('clear.go', { n })}
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
