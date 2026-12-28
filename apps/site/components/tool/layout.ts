import type { TPanel } from '@/lib/tool/ui';

export interface IPanelBox {
  // 'side' stands beside the clock; 'sheet' rises from the bottom of a phone, above the tab bar.
  kind: 'side' | 'sheet';
  // Width for a side panel, height for a sheet.
  size: number;
}

export const PANEL_EDGE = 32;
export const TAB_BAR_H = 76;

// The room a panel takes, so the stage can move the clock into what is left and the panel never covers it.
export function panelBox(panel: TPanel, W: number, H: number): IPanelBox | null {
  if (panel === 'none') return null;
  if (W < 600) return { kind: 'sheet', size: Math.round((H - TAB_BAR_H) * (W < 360 ? 0.6 : 0.66)) };
  if (W < 1200) return { kind: 'side', size: 400 };
  return { kind: 'side', size: panel === 'faces' ? 780 : 460 };
}
