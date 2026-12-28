'use client';

import { useTheme } from 'next-themes';
import { useIsClient } from 'usehooks-ts';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

type TChoice = 'system' | 'light' | 'dark';

const CHOICES: readonly TChoice[] = ['system', 'light', 'dark'];

// The footer's System / Light / Dark switch. OLED counts as Dark here; the full choice lives in the timer's Settings.
// Before mount nothing is marked, so the server never guesses the visitor's theme.
export function FooterTheme({ label, names }: { label: string; names: Record<TChoice, string> }) {
  const { theme, setTheme } = useTheme();
  const mounted = useIsClient();
  const current: TChoice | '' = !mounted
    ? ''
    : theme === 'light'
      ? 'light'
      : theme === undefined || theme === 'system'
        ? 'system'
        : 'dark';

  return (
    <ToggleGroup
      type="single"
      variant="segment"
      aria-label={label}
      value={current}
      onValueChange={(value) => {
        const next = CHOICES.find((choice) => choice === value);
        if (next) setTheme(next);
      }}
    >
      {CHOICES.map((value) => (
        <ToggleGroupItem key={value} value={value}>
          {names[value]}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
