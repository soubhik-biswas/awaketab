'use client';

import { TriangleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TEXT_LINK } from './flow';

// The licence key by hand. A refused key turns the help line into the reason.
export function KeyForm({
  label,
  button,
  help,
  main = false,
  busy,
  error,
  manageHref,
  onKey,
  onEdit,
}: {
  label: string;
  button: string;
  help: string;
  main?: boolean;
  busy: boolean;
  error: string | null;
  manageHref: string;
  onKey: (key: string) => void;
  onEdit: () => void;
}) {
  const t = useTranslations('proflow.daylight.key');
  const [key, setKey] = useState('');
  const id = useId();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!busy) onKey(key);
  };
  return (
    <form className="mt-10 flex max-w-[620px] flex-col gap-1.5" onSubmit={submit} noValidate>
      <label htmlFor={id} className="type-small font-semibold">
        {label}
      </label>
      <span className="flex flex-wrap gap-2">
        <Input
          id={id}
          name="key"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          value={key}
          readOnly={busy}
          aria-invalid={error !== null || undefined}
          aria-describedby={`${id}-help`}
          onChange={(event) => {
            setKey(event.target.value);
            onEdit();
          }}
          className="h-14 w-auto min-w-0 flex-[1_1_160px]"
        />
        <Button type="submit" variant={main ? 'default' : 'secondary'} size="md" loading={busy}>
          {button}
        </Button>
      </span>
      <p
        id={`${id}-help`}
        aria-live="polite"
        className={
          error === null
            ? 'm-0 min-h-[22px] type-small text-ink-2'
            : 'm-0 flex min-h-[22px] items-start gap-2 type-small font-medium text-ink'
        }
      >
        {error === null ? (
          help
        ) : (
          <>
            <TriangleAlert className="mt-px size-5 flex-none text-blocked" strokeWidth={1.75} aria-hidden="true" />
            <span>
              {t(`error.${error}`)}
              {error === 'activation_limit' ? (
                <>
                  {' '}
                  <a href={manageHref} className={TEXT_LINK}>
                    {t('manage')}
                  </a>
                </>
              ) : null}
            </span>
          </>
        )}
      </p>
    </form>
  );
}
