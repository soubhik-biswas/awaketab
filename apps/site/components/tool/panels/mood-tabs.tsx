'use client';

import { useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useGlance } from '../context';

const TABS = ['moods', 'faces', 'vibes', 'sound'] as const;
type TMoodTab = (typeof TABS)[number];

export const isMoodTab = (panel: string): panel is TMoodTab => (TABS as readonly string[]).includes(panel);

export function MoodTabs() {
  const { panel } = useGlance();
  const t = useTranslations('tool.daylight.mood');
  const list = useRef<HTMLDivElement>(null);

  // A button inside the last tab may have led here. It is gone now, so focus moves to the tab it opened.
  useEffect(() => {
    const active = document.activeElement;
    if (isMoodTab(panel) && (!active || active === document.body))
      list.current?.querySelector<HTMLElement>('[role="tab"][data-state="active"]')?.focus({ preventScroll: true });
  }, [panel]);

  return (
    <TabsList
      ref={list}
      variant="line"
      aria-label={t('title')}
      className="w-full overflow-x-auto overflow-y-hidden [scrollbar-width:none]"
    >
      {TABS.map((id) => (
        <TabsTrigger key={id} value={id}>
          {t(`tab.${id}`)}
        </TabsTrigger>
      ))}
    </TabsList>
  );
}
