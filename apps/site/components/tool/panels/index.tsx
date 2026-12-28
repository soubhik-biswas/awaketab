'use client';

import { useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { isDrawerPanel, type TDrawerPanel, type TPanel } from '@/lib/tool/ui';
import { useGlance } from '../context';
import { FacesPanel } from './faces';
import { FeedbackPanel } from './feedback';
import { StudioPanel, VibesPanel } from './look';
import { ClearPanel, HelpPanel, LanguagePanel, SharePanel } from './misc';
import { isMoodTab, MoodTabs } from './mood-tabs';
import { MoodsPanel } from './mood';
import { DevicesPanel, PlanPanel, ProDonePanel, ProPanel } from './pro';
import { RecentsPanel } from './recents';
import { SettingsPanel } from './settings';
import { PanelShell } from './shell';
import { SoundPanel } from './sound';

const BODIES: Record<TDrawerPanel, () => ReactNode> = {
  moods: MoodsPanel,
  faces: FacesPanel,
  vibes: VibesPanel,
  sound: SoundPanel,
  studio: StudioPanel,
  recents: RecentsPanel,
  settings: SettingsPanel,
  help: HelpPanel,
  feedback: FeedbackPanel,
  share: SharePanel,
  devices: DevicesPanel,
  clear: ClearPanel,
  language: LanguagePanel,
  pro: ProPanel,
  proDone: ProDonePanel,
  plan: PlanPanel,
};

// The panels that Settings leads to. Opened from there they have Back.
const UNDER_SETTINGS: readonly TPanel[] = [
  'studio',
  'help',
  'feedback',
  'share',
  'devices',
  'clear',
  'language',
  'pro',
  'plan',
];

export function Panels() {
  const g = useGlance();
  const t = useTranslations('tool.daylight.mood');
  const { panel } = g;
  // The last panel stays drawn while it leaves, so the way out has something to move.
  const [seen, setSeen] = useState<{ last: TPanel; kind: TDrawerPanel; back: boolean }>({
    last: 'none',
    kind: 'moods',
    back: false,
  });
  if (seen.last !== panel)
    setSeen({
      last: panel,
      kind: isDrawerPanel(panel) ? panel : seen.kind,
      back: isDrawerPanel(panel)
        ? UNDER_SETTINGS.includes(panel) && (seen.last === 'settings' || (seen.back && seen.last !== 'none'))
        : seen.back,
    });
  const { kind, back } = seen;
  const mood = isMoodTab(kind);
  const Body = BODIES[kind];
  return (
    <Tabs value={kind} onValueChange={(v) => isMoodTab(v) && g.a.open(v)} className="contents">
      <PanelShell
        open={isDrawerPanel(panel)}
        title={mood ? t('title') : g.t(`panel.${kind}.t`)}
        view={kind}
        back={back ? () => g.a.open('settings') : undefined}
        tabs={mood ? <MoodTabs /> : undefined}
      >
        {mood ? (
          <TabsContent value={kind} tabIndex={-1}>
            <Body />
          </TabsContent>
        ) : (
          <Body />
        )}
      </PanelShell>
    </Tabs>
  );
}
