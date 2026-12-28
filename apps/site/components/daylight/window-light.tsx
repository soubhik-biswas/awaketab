import type { CSSProperties } from 'react';
import { cn } from '@/lib/utils';

export interface IWindowLightProps {
  // The share of the session that has passed, 0 to 1: the left edge of the light.
  p?: number;
  // How open the blinds are, 0 to 1.
  slat?: number;
  // Strength, 0 to 1.
  glow?: number;
  // 0 to 1: keeps the light inside --veil-top, --veil-bottom and --veil-end, so no slat runs through small text.
  veil?: number;
  // `vibe-aurora`, `vibe-night`, `vibe-rain`, `vibe-sunset` or `vibe-lava`; it moves only with `vibe-moving`.
  className?: string;
  style?: CSSProperties;
}

export function WindowLight({ p = 0, slat = 1, glow = 0.93, veil, className, style }: IWindowLightProps) {
  return (
    <div
      aria-hidden="true"
      data-slot="window-light"
      data-veil={veil === undefined ? undefined : ''}
      className={cn('window-light', className)}
      style={{ '--p': p, '--slat': slat, '--glow': glow, '--veil': veil, ...style } as CSSProperties}
    >
      <span>
        <i>
          <b />
        </i>
      </span>
    </div>
  );
}
