'use client';

import { Pause, Square } from 'lucide-react';
import { Mark } from '@/components/brand/mark';
import { WindowLight } from '@/components/daylight/window-light';
import { StatusPill, type TStatusState } from '@/components/product/status-pill';
import type { TFaceState } from '@/components/face';
import {
  Backdrop,
  BrowserFrame,
  CentredHeader,
  dial,
  Eyebrow,
  FaceAt,
  Headline,
  MainButton,
  Text,
  ToolShot,
} from './kit';

const CWS_FRAME = { x: 179, y: 150, w: 922 } as const;
// The frame's content area starts inside the 1 px border, under the 40 px title bar.
const OX = CWS_FRAME.x + 1;
const OY = CWS_FRAME.y + 41;

function ToolCws({ tone, eyebrow, headline }: { tone: 'dark' | 'light'; eyebrow: string; headline: string }) {
  return (
    <>
      <CentredHeader eyebrow={eyebrow} eyebrowY={48} headline={headline} headlineY={97} />
      <BrowserFrame tone={tone} {...CWS_FRAME}>
        <ToolShot w={CWS_FRAME.w} />
      </BrowserFrame>
    </>
  );
}

export const Cws01 = () => (
  <ToolCws tone="light" eyebrow="Free · no install · no account" headline="Keep this screen awake." />
);

export const Cws02 = () => <ToolCws tone="dark" eyebrow="While it runs" headline="Readable from across the room." />;

export const Cws03 = () => (
  <ToolCws tone="light" eyebrow="75 clock faces, all free" headline="Pick a clock that feels like yours." />
);

const RECIPE = ['Fold in the butter,', 'then rest the', 'dough for 20', 'minutes.'];
const RECIPE_Y = [300, 345, 391, 437];
const BARS = [
  [695, 482],
  [635, 508],
  [666, 534],
] as const;

function Popup() {
  return (
    <div className="absolute top-[176px] left-[738px] isolate h-[540px] w-[360px] overflow-hidden rounded-panel border border-line bg-[linear-gradient(100deg,var(--wall),var(--wall-hi))] shadow-e3">
      <WindowLight p={0.36} className="-z-1" />
      <div className="absolute top-4 left-4">
        <Mark lockup="horizontal" tone="light" size={24} />
      </div>
      <Text x={0} y={76} center style={{ display: 'flex', justifyContent: 'center' }}>
        <StatusPill state="awake" label="Awake · 38 min" />
      </Text>
      <FaceAt face="ring" theme="light" cx={180} cy={194} size={dial(196)} />
      <div className="absolute inset-x-4 top-[318px] h-1.5 rounded-full bg-awake" />
      <Text x={16} y={344} style={{ fontSize: 15 }}>
        11:03 AM
      </Text>
      <Text x={274} y={344} style={{ fontSize: 15, fontWeight: 600 }}>
        11:42 AM
      </Text>
      <div className="absolute inset-x-4 top-[368px] grid grid-cols-4 text-center text-[16px] font-medium">
        {['15m', '30m', '1h', 'No end'].map((s) => (
          <span key={s}>{s}</span>
        ))}
      </div>
      <MainButton x={16} y={414} w={200} h={56} size={17}>
        <Pause size={17} fill="currentColor" strokeWidth={0} aria-hidden="true" />
        Pause
      </MainButton>
      <div className="absolute top-[414px] left-[226px] flex h-14 w-[118px] items-center justify-center gap-2 rounded-control border border-edge bg-sheet text-[17px] font-semibold">
        <Square size={15} fill="currentColor" aria-hidden="true" />
        Stop
      </div>
      <Text x={16} y={505} style={{ fontSize: 14 }}>
        Works in any tab
      </Text>
      <Text x={214} y={505} style={{ fontSize: 14, fontWeight: 500, textDecoration: 'underline' }}>
        Open the full app ↗
      </Text>
    </div>
  );
}

export function Cws04() {
  return (
    <>
      <CentredHeader
        eyebrow="One click from the toolbar"
        eyebrowY={48}
        headline="Works in any tab, until you stop it."
        headlineY={97}
      />
      <BrowserFrame tone="light" url="recipes.example/sourdough" urlW={205} {...CWS_FRAME}>
        <div style={{ position: 'absolute', inset: 0, background: 'var(--sheet)' }}>
          <Text x={236 - OX} y={255 - OY} className="text-ink-2" style={{ fontSize: 17 }}>
            Recipe · step 4 of 9
          </Text>
          {RECIPE.map((l, i) => (
            <Text
              key={l}
              x={236 - OX}
              y={(RECIPE_Y[i] ?? 0) - OY}
              style={{ fontSize: 40, fontWeight: 600, letterSpacing: '-0.028em' }}
            >
              {l}
            </Text>
          ))}
          {BARS.map(([end, y]) => (
            <span
              key={y}
              style={{
                position: 'absolute',
                left: 236 - OX,
                top: y - OY - 6,
                width: end - 236,
                height: 12,
                borderRadius: 6,
                background: 'var(--well)',
              }}
            />
          ))}
        </div>
      </BrowserFrame>
      <Popup />
    </>
  );
}

const STATES: readonly {
  face: TFaceState;
  pill: TStatusState;
  label: string;
  caption: readonly [string, string];
}[] = [
  {
    face: 'running',
    pill: 'awake',
    label: 'Awake · until 11:42 AM',
    caption: ['The browser said yes. Green means', 'it is really on.'],
  },
  {
    face: 'paused',
    pill: 'paused',
    label: 'Paused · 38 min left',
    caption: ['You pressed Pause. One tap picks it', 'up again.'],
  },
  {
    face: 'blocked',
    pill: 'blocked',
    label: 'Not awake · the browser said no',
    caption: ['If something blocks it, you see it in', 'words, with the fix.'],
  },
];

export function Cws05() {
  return (
    <>
      <Backdrop p={0.08} plain />
      <Eyebrow center y={105} size={19}>
        It never pretends
      </Eyebrow>
      <Headline center y={158} size={52}>
        Green only when it’s really on.
      </Headline>
      {STATES.map((s, i) => (
        <div
          key={s.face}
          className="absolute top-[259px] h-[392px] w-[331px] rounded-panel border border-line bg-sheet shadow-e2"
          style={{ left: [116, 475, 833][i] }}
        >
          <FaceAt face="ring" theme="light" state={s.face} cx={165} cy={124} size={dial(196)} />
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 290,
              transform: 'translateY(-50%)',
              display: 'flex',
              justifyContent: 'center',
            }}
          >
            <StatusPill state={s.pill} label={s.label} />
          </div>
          {s.caption.map((c, k) => (
            <Text key={c} center y={334 + k * 22} className="text-ink-2" style={{ fontSize: 16 }}>
              {c}
            </Text>
          ))}
        </div>
      ))}
    </>
  );
}
