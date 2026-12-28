'use client';

import { useTranslations } from 'next-intl';
import { ROW, RowText, SwitchRow, usePanelText } from '@/components/tool/panels/rows';
import { useMounted } from '@/lib/surfaces/hooks';
import { miniTier } from '@/lib/surfaces/pip';
import { updateSettings, useToolSettings } from '@/lib/tool/settings';

// It promises only what this browser can do: open by itself, one tap when a session starts, or not at all.
export function useMiniSetting(): { title: string; desc: string; can: boolean } {
  const t = useTranslations('surfaces.pip');
  const p = usePanelText();
  const tier = useMounted() ? miniTier() : 'none';
  const desc = tier === 'auto' ? p('settings.miniD') : tier === 'tap' ? t('tapD') : t('noneD');
  return { title: t('auto'), desc, can: tier !== 'none' };
}

export function MiniSetting() {
  const { title, desc, can } = useMiniSetting();
  const { autoMini } = useToolSettings();
  if (!can) {
    return (
      <div className={ROW}>
        <RowText title={title} desc={desc} />
      </div>
    );
  }
  return (
    <SwitchRow
      title={title}
      desc={desc}
      checked={autoMini}
      onChange={(on) => {
        updateSettings({ autoMini: on });
      }}
    />
  );
}
