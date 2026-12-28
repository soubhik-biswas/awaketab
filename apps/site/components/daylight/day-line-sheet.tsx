import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Keyboard, Pencil, Play, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerClose, DrawerContent, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer';
import { cn } from '@/lib/utils';
import type { IEntry } from './day-line-entry';
import { EntryError, EntryInput } from './day-line-field';

interface ITypeSheetProps {
  id: string;
  entry: IEntry;
  disabled: boolean;
  onSubmit?: (() => void) | undefined;
}

// Phones type in a sheet that stands on the keyboard, so the clock and the status stay in view above it.
export function TypeSheet({ id, entry, disabled, onSubmit }: ITypeSheetProps) {
  const t = useTranslations('tool');
  const [open, setOpen] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const summary = entry.error ? entry.text : (entry.until ?? entry.length ?? '');

  const submit = () => {
    setOpen(false);
    onSubmit?.();
  };

  return (
    <>
      <Drawer open={open} onOpenChange={setOpen} modal={false}>
        <DrawerTrigger asChild>
          {entry.text.trim() ? (
            <Button
              variant="secondary"
              disabled={disabled}
              aria-label={t('daylight.line.typeNow', { value: summary })}
              aria-describedby={entry.error ? errorId : undefined}
              className={cn(
                'mt-1 h-14 w-full justify-between px-4 text-[17px] font-semibold',
                entry.error && 'border-[2.5px] border-blocked',
              )}
            >
              <span className="min-w-0 truncate">{summary}</span>
              <Pencil aria-hidden="true" strokeWidth={1.75} className="size-5" />
            </Button>
          ) : (
            <Button
              variant="ghost"
              disabled={disabled}
              className="mt-1 h-auto min-h-11 w-full gap-2.5 px-3 py-2 text-[17px] font-medium whitespace-normal"
            >
              <Keyboard aria-hidden="true" strokeWidth={1.75} className="size-5" />
              {t('daylight.line.type')}
            </Button>
          )}
        </DrawerTrigger>
        <DrawerContent
          aria-describedby={undefined}
          className="gap-2 px-5"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            field.current?.focus();
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <DrawerTitle className="text-[23px] leading-[1.42] font-medium tracking-[-0.01em]">
              {t('daylight.line.sheetTitle')}
            </DrawerTitle>
            <DrawerClose asChild>
              <Button variant="ghost" size="icon" aria-label={t('close')} className="-me-3">
                <X aria-hidden="true" strokeWidth={1.75} className="size-5" />
              </Button>
            </DrawerClose>
          </div>
          <label htmlFor={id} className="type-small font-semibold">
            {t('daylight.line.field')}
          </label>
          <EntryInput id={id} entry={entry} helpId={helpId} inputRef={field} className="h-14" onSubmit={submit} />
          <p
            id={helpId}
            role="status"
            className={cn('flex min-h-[22px] items-start gap-2 type-small', entry.error && 'font-medium')}
          >
            {entry.error ? (
              <EntryError text={entry.error} />
            ) : (
              <span className="text-ink-2">
                <b className="font-bold text-ink">
                  {entry.end === null ? t('daylight.line.stays') : t('glance.face.ends', { time: entry.end })}
                </b>
                {entry.length === null ? null : ` · ${entry.length}`}
              </span>
            )}
          </p>
          <Button className="mt-1 h-auto min-h-14 w-full px-6 py-2 text-[17px] whitespace-normal" onClick={submit}>
            {onSubmit ? (
              <>
                <Play aria-hidden="true" fill="currentColor" className="size-[18px]" />
                {t('glance.set.cta', { len: entry.until ?? entry.length ?? t('glance.set.noEnd') })}
              </>
            ) : (
              t('daylight.line.use')
            )}
          </Button>
        </DrawerContent>
      </Drawer>
      {entry.error && !open ? (
        <p id={errorId} className="mt-2 flex items-start justify-center gap-2 type-small font-medium text-ink">
          <EntryError text={entry.error} />
        </p>
      ) : null}
    </>
  );
}
