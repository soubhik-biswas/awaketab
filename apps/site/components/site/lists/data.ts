import type { TCell } from '../blocks';
import { no, tx, yes } from '../blocks';

// The words of the five list pages, in English like the pages themselves. The titles come from the articles; a slug
// that is missing here is still listed, with its own description.

interface ILength {
  preset: string;
  name: string;
  start: string;
  // How far the light reaches across the page, as a share of its width; the last one has no edge.
  reach: number;
}

export const LENGTHS: readonly ILength[] = [
  { preset: 'p30', name: '30 min', start: 'Start 30 minutes', reach: 21 },
  { preset: 'p45', name: '45 min', start: 'Start 45 minutes', reach: 30 },
  { preset: 'p60', name: '1 hour', start: 'Start 1 hour', reach: 40 },
  { preset: 'p120', name: '2 hours', start: 'Start 2 hours', reach: 78 },
  { preset: 'pinf', name: 'No end', start: 'Start with no end', reach: 100 },
];

export const USES: Record<string, string> = {
  teleprompter: 'Put your script beside it',
  'work-laptop': 'No install, no admin rights',
  workouts: 'Lock the phone’s rotation first',
  classroom: 'A countdown the class can read',
  'sheet-music': 'Beside the score app',
  reading: 'Reader apps go side by side',
  'video-calls': 'For when the call’s video pauses',
  presentations: 'Full-screen slides hide the tab, so open the mini clock',
  cooking: 'Huge digits, and buttons for a knuckle',
  'ai-agents': 'And when caffeinate fits better',
  dashboards: 'A link that starts itself',
  downloads: 'A visible tab also stops idle sleep',
  kiosk: 'Pair it with the system’s kiosk mode',
  'night-clock': 'Plug in, and dim at night',
};

export interface ITableGroup {
  title: string;
  rows: ReadonlyArray<{ slug: string; cells: readonly TCell[] }>;
}

export const DEVICES: readonly ITableGroup[] = [
  {
    title: 'Phones and tablets',
    rows: [
      {
        slug: 'iphone-safari',
        cells: [
          yes('Safari 16.4 or later'),
          no('No'),
          tx('Safari needs one tap first. Low Power Mode sets Auto-Lock to 30 seconds.'),
        ],
      },
      {
        slug: 'ios-home-screen',
        cells: [yes('iOS 18.4 or later'), no('No'), tx('On older iOS, open AwakeTab in Safari instead.')],
      },
      { slug: 'ipad', cells: [yes('iPadOS 16.4 or later'), no('No'), tx('Safari needs one tap first.')] },
      {
        slug: 'android-chrome',
        cells: [yes('Chrome 84 or later'), no('No'), tx('Leave Chrome and your normal screen timeout comes back.')],
      },
      {
        slug: 'samsung-internet',
        cells: [
          yes('Version 14 or later'),
          no('No'),
          tx('Sleeping-apps settings can close the browser after you leave it.'),
        ],
      },
    ],
  },
  {
    title: 'Computers',
    rows: [
      {
        slug: 'windows-11',
        cells: [yes('Chrome and Edge 84, Firefox 126'), yes('With the extension'), tx('No admin rights needed.')],
      },
      {
        slug: 'macos',
        cells: [
          yes('Chrome and Edge 84, Safari 16.4, Firefox 126'),
          yes('With the extension'),
          tx('A tab cannot keep a closed MacBook awake.'),
        ],
      },
      {
        slug: 'chromebook',
        cells: [yes('Chrome 84 or later'), yes('With the extension'), tx('School and work rules still win.')],
      },
      {
        slug: 'linux',
        cells: [
          yes('Chrome and Edge 84, Firefox 126'),
          yes('With the extension'),
          tx('Your desktop must honour the browser’s request.'),
        ],
      },
    ],
  },
  {
    title: 'Browsers on any computer',
    rows: [
      {
        slug: 'edge',
        cells: [
          yes('Edge 84 or later'),
          yes('Extension, Edge 116'),
          tx('Sleeping tabs only affect tabs in the background.'),
        ],
      },
      {
        slug: 'firefox',
        cells: [yes('Firefox 126 or later'), no('No'), tx('Refused at 5% battery or less, unless charging.')],
      },
    ],
  },
];

export const COMPARE: ITableGroup['rows'] = [
  {
    slug: 'caffeine',
    cells: [
      tx('Mac menu-bar app, Windows tray app'),
      yes('Keeps going'),
      tx('Install'),
      tx('You work full screen in other apps all day.'),
    ],
  },
  {
    slug: 'amphetamine',
    cells: [
      tx('Mac app with triggers'),
      yes('Keeps going'),
      tx('Mac App Store'),
      tx('It has to start by itself, or the lid has to close.'),
    ],
  },
  {
    slug: 'powertoys-awake',
    cells: [
      tx('Windows background app'),
      yes('Keeps going'),
      tx('PowerToys installer'),
      tx('A long job can run with the screen dark.'),
    ],
  },
  {
    slug: 'caffeinate-command',
    cells: [
      tx('Command in the Mac Terminal'),
      yes('Keeps going'),
      tx('Part of macOS'),
      tx('The job is a command in Terminal.'),
    ],
  },
  {
    slug: 'nosleep-page',
    cells: [tx('Web page'), no('Stops'), tx('None'), tx('You want the simplest page, with no status or end time.')],
  },
  {
    slug: 'nosleep-js',
    cells: [tx('Code library'), no('Stops'), tx('npm package'), tx('You need a package from npm today.')],
  },
  {
    slug: 'mouse-jigglers',
    cells: [
      tx('USB device, or an app that moves the pointer'),
      yes('Keeps going'),
      tx('Plug in, or install'),
      tx('An app on your own computer times out without input.'),
    ],
  },
];

interface ISymptom {
  slug: string;
  symptom: string;
  cause: string;
}

export const SYMPTOMS: readonly ISymptom[] = [
  {
    slug: 'windows-11-screen-turns-off-after-1-minute',
    symptom: 'It goes dark one minute after I lock the PC.',
    cause: 'The lock screen has its own 60-second timer.',
  },
  {
    slug: 'iphone-auto-lock-never-greyed-out',
    symptom: 'Auto-Lock is grey and stuck at 30 seconds.',
    cause: 'Low Power Mode, or a work or school profile.',
  },
  {
    slug: 'second-monitor-turns-off',
    symptom: 'Only the second monitor goes off.',
    cause: 'Check the cable, DisplayPort and the monitor’s own auto-off.',
  },
  {
    slug: 'mac-prevent-sleep-lid-closed',
    symptom: 'The Mac sleeps when I close the lid.',
    cause: 'No web page can stop that. Power and an external display can.',
  },
  {
    slug: 'lock-screen-vs-sleep',
    symptom: 'It stays on, but asks for my password.',
    cause: 'Those are two separate settings.',
  },
  {
    slug: 'android-screen-timeout-one-app',
    symptom: 'I want it on for one app only.',
    cause: 'Android has one timeout for every app. One Chrome tab can differ.',
  },
  {
    slug: 'chrome-energy-saver',
    symptom: 'It goes dark when Chrome saves energy.',
    cause: 'Energy Saver is probably not the cause.',
  },
];

export const LEARN_FIRST = 'how-awaketab-works';

export const LEARN: ReadonlyArray<{ title: string; items: ReadonlyArray<{ slug: string; line: string }> }> = [
  {
    title: 'What to expect of it',
    items: [
      {
        slug: 'honest-limits',
        line: 'It cannot beat a closed lid, change your chat status or work from a hidden tab.',
      },
      {
        slug: 'does-a-wake-lock-keep-teams-green',
        line: 'Teams watches your keyboard and mouse, not your screen.',
      },
      {
        slug: 'low-power-mode-and-wake-locks',
        line: 'Firefox stops at 5% battery. On iPhone, Low Power Mode shortens Auto-Lock.',
      },
      { slug: 'faq', line: 'Hidden tabs, closed lids, sound, battery, price and your data.' },
    ],
  },
  {
    title: 'How we know',
    items: [
      { slug: 'browser-support-matrix', line: 'Chrome and Edge 84, Firefox 126, Safari 16.4 and more.' },
      {
        slug: 'how-we-tested',
        line: 'Documentation, engine source and automated tests today. Device results as they are recorded.',
      },
      {
        slug: 'screen-wake-lock-api-guide',
        line: 'For developers: the request, the errors and asking again.',
      },
    ],
  },
];
