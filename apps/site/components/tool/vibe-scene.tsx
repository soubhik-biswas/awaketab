import { WindowLight } from '@/components/daylight/window-light';
import type { TVibe } from '@/lib/tool/settings';

// A still picture of a vibe, for the launch images.
export function VibeScene({ vibe }: { vibe: TVibe }) {
  return <WindowLight p={0.2} className={`vibe-${vibe}`} />;
}
