import { useState, type Ref } from 'react';
import { useTranslations } from 'next-intl';
import { TriangleAlert } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { IEntry } from './day-line-entry';

interface IEntryInputProps {
  id: string;
  entry: IEntry;
  helpId: string;
  disabled?: boolean;
  className?: string;
  inputRef?: Ref<HTMLInputElement>;
  onSubmit?: (() => void) | undefined;
  onTyping?: (on: boolean) => void;
}

// The field reads the text at every letter. Enter starts the session, unless the text could not be read.
export function EntryInput({ id, entry, helpId, disabled, className, inputRef, onSubmit, onTyping }: IEntryInputProps) {
  return (
    <Input
      id={id}
      ref={inputRef}
      type="text"
      value={entry.text}
      placeholder={entry.placeholder}
      disabled={disabled}
      aria-invalid={entry.error ? true : undefined}
      aria-describedby={helpId}
      autoComplete="off"
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      enterKeyHint="go"
      maxLength={60}
      className={cn('text-[17px]', className)}
      onFocus={() => {
        entry.begin();
        onTyping?.(true);
      }}
      onBlur={() => onTyping?.(false)}
      onChange={(e) => entry.change(e.currentTarget.value)}
      onKeyDown={(e) => {
        // The Enter that picks a word in a Japanese or Chinese keyboard is not a start.
        if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
        e.preventDefault();
        if (!entry.error) onSubmit?.();
      }}
    />
  );
}

export function EntryError({ text }: { text: string }) {
  return (
    <>
      <TriangleAlert aria-hidden="true" strokeWidth={1.75} className="mt-px size-5 flex-none text-blocked" />
      <span>{text}</span>
    </>
  );
}

interface IInlineEntryProps {
  id: string;
  entry: IEntry;
  answer: string;
  disabled: boolean;
  // On the desktop row the error stands above the line; in the phone form it goes below the field.
  wide: { left: number; width: number } | null;
  onSubmit?: (() => void) | undefined;
}

export function InlineEntry({ id, entry, answer, disabled, wide, onSubmit }: IInlineEntryProps) {
  const t = useTranslations('tool.daylight.line');
  const [typing, setTyping] = useState(false);
  const helpId = `${id}-help`;
  return (
    <>
      <div
        className={cn(
          'flex items-center gap-3 type-small text-ink-2',
          wide ? 'absolute top-0' : 'mt-4 flex-wrap justify-center gap-y-1.5',
        )}
        style={wide ? { insetInlineStart: wide.left } : undefined}
      >
        <label htmlFor={id} className={cn('whitespace-nowrap', !wide && 'first-letter:uppercase')}>
          {t('orType')}
        </label>
        <div className={wide ? undefined : 'w-80 max-w-full'} style={wide ? { width: wide.width } : undefined}>
          <EntryInput
            id={id}
            entry={entry}
            helpId={helpId}
            disabled={disabled}
            className={wide ? 'h-11' : 'h-14'}
            onSubmit={onSubmit}
            onTyping={setTyping}
          />
        </div>
      </div>
      <p
        id={helpId}
        role="status"
        className={cn(
          entry.error ? 'flex items-start gap-2 type-small font-medium text-ink' : 'sr-only',
          entry.error && (wide ? 'absolute end-0 bottom-full mb-2' : 'mt-2 justify-center'),
        )}
      >
        {entry.error ? <EntryError text={entry.error} /> : typing && entry.text ? answer : null}
      </p>
    </>
  );
}
