'use client';

import { useId, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronRight, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { TToolLang } from '@/lib/tool/strings';
import { cn } from '@/lib/utils';
import { isLive } from '@/lib/wake';
import { useGlance } from '../context';

export const LANG_NAMES: Record<TToolLang, string> = {
  en: 'English',
  de: 'Deutsch',
  es: 'Español',
  fr: 'Français',
  'pt-br': 'Português (Brasil)',
  ja: '日本語',
  zh: '中文',
  hi: 'हिन्दी',
};

export const ROW = 'flex min-h-15 w-full items-center gap-4 py-2 text-start text-ink';
export const ROW_PRESS =
  'cursor-pointer transition-[background-color,box-shadow] duration-quick ease-out hover:bg-well hover:shadow-[-8px_0_0_var(--well),8px_0_0_var(--well)] focus-visible:outline-offset-0';
export const LIST = 'divide-y divide-line';

export const usePanelText = () => useTranslations('tool.daylight.panels');

export function RowText({ title, desc, id }: { title: ReactNode; desc?: ReactNode; id?: string }) {
  return (
    <span className="min-w-0 flex-1 leading-[1.35]">
      <span id={id ? `${id}-t` : undefined} className="block type-body leading-[1.35] font-semibold">
        {title}
      </span>
      {desc ? (
        <span id={id ? `${id}-d` : undefined} className="mt-0.5 block type-small leading-[1.35] text-ink-2">
          {desc}
        </span>
      ) : null}
    </span>
  );
}

export function PanelHeading({ children, side }: { children: ReactNode; side?: ReactNode }) {
  return (
    <div className="mt-6 flex min-h-11 flex-wrap items-center justify-between gap-x-3">
      <h3 className="m-0 type-subhead">{children}</h3>
      {side}
    </div>
  );
}

interface IGoRowProps {
  title: string;
  desc?: string;
  value?: string;
  go?: () => void;
  href?: string;
  disabled?: boolean;
}

export function GoRow({ title, desc, value, go, href, disabled = false }: IGoRowProps) {
  const g = useGlance();
  const p = usePanelText();
  const inside = (
    <>
      <RowText title={title} desc={desc} />
      {value ? <span className="max-w-2/5 text-end type-small text-ink-2">{value}</span> : null}
      {disabled ? null : <ChevronRight className="size-5 flex-none text-ink-2" strokeWidth={1.75} aria-hidden="true" />}
    </>
  );
  if (href !== undefined) {
    // Leaving this page would end the session, so while one runs a link opens beside it.
    const beside = isLive(g.st);
    return (
      <a href={href} {...(beside ? { target: '_blank', rel: 'noopener' } : {})} className={cn(ROW, ROW_PRESS)}>
        {inside}
        {beside ? <span className="sr-only">{p('newTab')}</span> : null}
      </a>
    );
  }
  return (
    <button
      type="button"
      onClick={go}
      disabled={disabled}
      className={cn(ROW, 'border-0 bg-transparent', disabled ? 'cursor-not-allowed text-ink-2' : ROW_PRESS)}
    >
      {inside}
    </button>
  );
}

export function SwitchRow({
  title,
  desc,
  checked,
  onChange,
}: {
  title: string;
  desc?: string;
  checked: boolean;
  onChange: (on: boolean) => void;
}) {
  const id = useId();
  return (
    <label className={cn(ROW, ROW_PRESS)}>
      <RowText title={title} desc={desc} id={id} />
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        aria-labelledby={`${id}-t`}
        aria-describedby={desc ? `${id}-d` : undefined}
      />
    </label>
  );
}

export function SegmentRow<T extends string>({
  title,
  desc,
  value,
  options,
  onChange,
}: {
  title: string;
  desc?: string;
  value: T;
  options: ReadonlyArray<readonly [T, string]>;
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <div className="grid gap-2 pt-3 pb-4">
      <RowText title={title} desc={desc} id={id} />
      <ToggleGroup
        type="single"
        variant="segment"
        value={value}
        onValueChange={(next) => {
          const hit = options.find(([key]) => key === next);
          if (hit) onChange(hit[0]);
        }}
        aria-labelledby={`${id}-t`}
        aria-describedby={desc ? `${id}-d` : undefined}
        className="flex w-full"
      >
        {options.map(([key, label]) => (
          <ToggleGroupItem
            key={key}
            value={key}
            className="h-auto min-h-11 min-w-0 flex-auto px-2 type-small leading-[1.1] whitespace-normal"
          >
            {label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}

export function SearchField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const p = usePanelText();
  // Esc empties the field first; the panel closes on the next one.
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !value) return;
    e.preventDefault();
    onChange('');
  };
  return (
    <div className="relative">
      <Search
        className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <Input
        type="text"
        role="searchbox"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
        }}
        onKeyDown={onKeyDown}
        className="h-11 ps-[46px] pe-11"
      />
      {value ? (
        <Button
          variant="ghost"
          size="icon"
          aria-label={p('clearSearch')}
          onClick={(e) => {
            onChange('');
            e.currentTarget.parentElement?.querySelector('input')?.focus();
          }}
          className="absolute end-0 top-0"
        >
          <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
        </Button>
      ) : null}
    </div>
  );
}

// Two labels in one place: the words crossfade and the width stays.
export function SwapLabel({ on, from, to }: { on: boolean; from: ReactNode; to: ReactNode }) {
  const side =
    'col-start-1 row-start-1 inline-flex items-center justify-center gap-2.5 transition-opacity duration-quick';
  return (
    <span className="inline-grid">
      <span aria-hidden={on} className={cn(side, on && 'opacity-0')}>
        {from}
      </span>
      <span aria-hidden={!on} className={cn(side, !on && 'opacity-0')}>
        {to}
      </span>
    </span>
  );
}
