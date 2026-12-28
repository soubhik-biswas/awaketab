import type { MetadataRoute } from 'next';
import { startHref } from '@/lib/routes';

type TWidget = {
  name: string;
  short_name: string;
  description: string;
  tag: string;
  template: string;
  ms_ac_template: string;
  data: string;
  type: string;
  auth: boolean;
  update: number;
  icons: Array<{ src: string; sizes: string; type: string }>;
  screenshots: Array<{ src: string; sizes: string; label: string }>;
};

const ICON = [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }];
// Windows asks for a picture of each widget; the app icon stands in until widget screenshots exist.
const SHOT = (label: string) => [{ src: '/icons/icon-512.png', sizes: '512x512', label }];

const widget = (tag: string, name: string, description: string): TWidget => ({
  name,
  short_name: name,
  description,
  tag,
  template: tag,
  ms_ac_template: `/widgets/${tag}.json`,
  data: '/widgets/data.json',
  type: 'application/json',
  auth: false,
  update: 900,
  icons: ICON,
  screenshots: SHOT(name),
});

// The installed app: its icons, Android shortcuts for the presets, and the large, small and quick-start Windows
// widgets that the service worker keeps in step with the open tool.
export default function manifest(): MetadataRoute.Manifest & { widgets: TWidget[] } {
  return {
    id: '/',
    name: 'AwakeTab — Keep your screen awake',
    short_name: 'AwakeTab',
    description:
      'Keep your screen on with one click. A calm clock shows the time left. 75 faces, six living backgrounds, free — no install, no account.',
    start_url: '/?source=pwa',
    scope: '/',
    display: 'standalone',
    display_override: ['window-controls-overlay', 'standalone'],
    orientation: 'any',
    lang: 'en',
    dir: 'ltr',
    background_color: '#C2C9D4',
    theme_color: '#C2C9D4',
    categories: ['utilities', 'productivity'],
    icons: [
      { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Presenting · 1 hour', short_name: 'Presenting', url: startHref('p60', 'standard'), icons: ICON },
      { name: 'Cooking · 45 minutes', short_name: 'Cooking', url: startHref('p45', 'standard'), icons: ICON },
      { name: 'Reading · 30 minutes', short_name: 'Reading', url: startHref('p30', 'standard'), icons: ICON },
      { name: 'Until I stop', short_name: 'Until I stop', url: startHref('pinf', 'standard'), icons: ICON },
    ],
    widgets: [
      widget(
        'session',
        'Large',
        'Whether the screen is awake, the minutes left and when it ends. Start, add time, resume or stop.',
      ),
      widget('awake', 'Small', 'Whether the screen is awake, and the minutes left. Tap to open the timer.'),
      widget('presets', 'Quick start', 'One button: keep the screen awake for an hour, resume or stop.'),
    ],
  };
}
