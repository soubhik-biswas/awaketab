'use client';

import type { ReactNode } from 'react';
import { History, Search, Settings2, SunMedium, Timer, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { AppMark } from '@/components/brand/mark';
import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import type { TPanel } from '@/lib/tool/ui';
import type { TWakeState } from '@/lib/wake';
import { useGlance, type TT } from './context';
import { warmPanels } from './panels/lazy';

type TPlace = 'moods' | 'recents' | 'settings';

// The panels each place holds, so its button shows where the person is.
const INSIDE: Record<TPlace, readonly TPanel[]> = {
  moods: ['moods', 'faces', 'vibes', 'sound', 'studio'],
  recents: ['recents'],
  settings: ['settings', 'language', 'help', 'feedback', 'clear', 'share'],
};

const PLACES: ReadonlyArray<[TPlace, LucideIcon]> = [
  ['moods', SunMedium],
  ['recents', History],
  ['settings', Settings2],
];

interface IPlacesProps {
  t: TT;
  // Nothing opens before the tool is ready.
  panel?: TPanel;
  onPlace?: (place: TPanel) => void;
}

function usePlaceNames(t: TT): Record<TPlace, string> {
  const tt = useTranslations('tool.daylight.timer');
  return { moods: tt('mood'), recents: t('top.recents'), settings: t('top.settings') };
}

// The bar as the server draws it and as the tool uses it.
export function TopBarView({ t, panel = 'none', onPlace, state }: IPlacesProps & { state: TWakeState }) {
  const names = usePlaceNames(t);
  const place = (id: TPanel, on: boolean, children: ReactNode, keys?: string) => (
    <Button
      key={id}
      variant="ghost"
      aria-expanded={on}
      aria-keyshortcuts={keys}
      onClick={() => onPlace?.(on ? 'none' : id)}
      onPointerEnter={warmPanels}
      onFocus={warmPanels}
    >
      {children}
    </Button>
  );
  return (
    <>
      <AppMark state={state} />
      <nav aria-label={t('stage.label')}>
        {PLACES.map(([id, Icon]) =>
          place(
            id,
            INSIDE[id].includes(panel),
            <>
              <Icon strokeWidth={1.75} aria-hidden="true" />
              {names[id]}
            </>,
          ),
        )}
        {place(
          'palette',
          panel === 'palette',
          <>
            <Search strokeWidth={1.75} aria-hidden="true" />
            {t('top.search')}
            <Kbd aria-hidden="true" className="tm-keys-mac">
              ⌘K
            </Kbd>
            <Kbd aria-hidden="true" className="tm-keys-pc">
              Ctrl K
            </Kbd>
          </>,
          'Meta+K Control+K',
        )}
      </nav>
    </>
  );
}

// The same places on a phone, under the thumb.
export function TabBarView({ t, panel = 'none', onPlace }: IPlacesProps) {
  const names = usePlaceNames(t);
  const at = PLACES.find(([id]) => INSIDE[id].includes(panel))?.[0] ?? 'none';
  const tabs: ReadonlyArray<[TPlace | 'none', string, LucideIcon]> = [
    ['none', t('stage.label'), Timer],
    ...PLACES.map(([id, Icon]): [TPlace, string, LucideIcon] => [id, names[id], Icon]),
  ];
  return tabs.map(([id, name, Icon]) => (
    <button
      key={id}
      type="button"
      aria-current={at === id ? 'page' : undefined}
      onClick={() => onPlace?.(id)}
      onPointerEnter={warmPanels}
      className="tm-tab"
    >
      <span>
        <Icon className="size-[22px]" strokeWidth={1.75} aria-hidden="true" />
      </span>
      {name}
    </button>
  ));
}

export function TopBar() {
  const g = useGlance();
  return (
    <header className="tm-top tm-rests" data-rests="" inert={g.hidden}>
      <TopBarView t={g.t} panel={g.panel} state={g.st} onPlace={(p) => g.a.open(p)} />
    </header>
  );
}

export function TabBar() {
  const g = useGlance();
  return (
    <nav aria-label={g.t('stage.label')} className="tm-tabs tm-rests" data-rests="" inert={g.hidden}>
      <TabBarView t={g.t} panel={g.panel} onPlace={(p) => g.a.open(p)} />
    </nav>
  );
}
