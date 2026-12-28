'use client';

import { useGlance } from '../context';
import { ClearDialog } from './clear';
import { SettingsPanel } from './settings';

export { HelpPanel } from './help';
export { LanguagePanel } from './language';
export { SharePanel } from './share';

// Settings opens the question by itself; this is the same view for a panel that is opened by its name.
export function ClearPanel() {
  const g = useGlance();
  return (
    <>
      <SettingsPanel />
      <ClearDialog
        open
        onOpenChange={(open) => {
          if (!open) g.a.open('settings');
        }}
      />
    </>
  );
}
