'use client';

import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import type { TFaceId } from '@/components/face';
import type { TVibe } from '@/lib/tool/settings';
import { BrowserFrame, cardOf, CentredHeader, FaceAt, Logo, Text, ToolShot, VibeTile } from './kit';

const PH_FRAME = { x: 202, y: 150, w: 866 } as const;

export function Ph01() {
  return (
    <>
      <CentredHeader
        eyebrow="Free · no install · no account"
        eyebrowY={48}
        headline="Keep this screen awake."
        headlineY={97}
      />
      <Logo tone="light" x={38} y={48} size={32} />
      <BrowserFrame tone="light" {...PH_FRAME}>
        <ToolShot w={PH_FRAME.w} />
      </BrowserFrame>
    </>
  );
}

export function Ph02() {
  return (
    <>
      <CentredHeader
        eyebrow="While it runs"
        eyebrowY={48}
        headline="Touch it for three seconds. Trust it for an hour."
        headlineY={97}
      />
      <BrowserFrame tone="dark" {...PH_FRAME}>
        <ToolShot w={PH_FRAME.w} />
      </BrowserFrame>
    </>
  );
}

const PH03: readonly TFaceId[] = [
  'ring',
  'aurora',
  'liquid',
  'halo',
  'eclipse',
  'flip',
  'bold',
  'glass',
  'chrono',
  'orbit',
  'neon',
  'moon',
];

export function Ph03() {
  const xs = [135, 335, 535, 735, 935, 1135];
  return (
    <>
      <CentredHeader
        eyebrow="Clock faces"
        eyebrowY={98}
        headline="Seventy-five clocks. All of them free."
        headlineY={154}
      />
      {PH03.map((id, i) => (
        <FaceAt key={id} face={id} theme="light" cx={xs[i % 6] ?? 0} cy={i < 6 ? 336 : 542} size={cardOf(150)} />
      ))}
    </>
  );
}

const PH04: readonly { vibe: TVibe; label: string; face: TFaceId }[] = [
  { vibe: 'aurora', label: 'Aurora', face: 'aurora' },
  { vibe: 'night', label: 'Night sky', face: 'moon' },
  { vibe: 'rain', label: 'Rain on glass', face: 'liquid' },
  { vibe: 'sunset', label: 'Sunset', face: 'halo' },
  { vibe: 'lava', label: 'Lava lamp', face: 'blob' },
  { vibe: 'calm', label: 'Calm', face: 'ring' },
];

export function Ph04() {
  const xs = [69, 260, 452, 644, 836, 1029];
  return (
    <>
      <CentredHeader eyebrow="Mood" eyebrowY={98} headline="Set the mood. Six backgrounds." headlineY={152} />
      {PH04.map((v, i) => (
        <VibeTile key={v.vibe} vibe={v.vibe} label={v.label} x={xs[i] ?? 0} y={256} w={175} h={380} fs={17} inset={16}>
          <FaceAt face={v.face} theme="light" cx={87.5} cy={190} size={cardOf(138)} />
        </VibeTile>
      ))}
    </>
  );
}

function Item({ y, children }: { y: number; children: ReactNode }) {
  return (
    <Text x={29} y={y} style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 18 }}>
      <Check size={20} strokeWidth={2} aria-hidden="true" />
      {children}
    </Text>
  );
}

interface IPlanProps {
  x: number;
  y: number;
  w: number;
  h: number;
  pro?: boolean;
  eyebrow: string;
  title: readonly string[];
  items: readonly string[];
  itemsY: readonly number[];
}

function Plan({ x, y, w, h, pro = false, eyebrow, title, items, itemsY }: IPlanProps) {
  return (
    <div
      className={`absolute rounded-panel border bg-sheet shadow-e2 ${pro ? 'border-edge' : 'border-line'}`}
      style={{ left: x, top: y, width: w, height: h }}
    >
      <Text x={29} y={38} className="text-ink-2" style={{ fontSize: 17, fontWeight: 500 }}>
        {eyebrow}
      </Text>
      {title.map((line, i) => (
        <Text key={line} x={29} y={81 + i * 41} style={{ fontSize: 32, fontWeight: 600, letterSpacing: '-0.028em' }}>
          {line}
        </Text>
      ))}
      {items.map((it, i) => (
        <Item key={it} y={itemsY[i] ?? 0}>
          {it}
        </Item>
      ))}
    </div>
  );
}

export function Ph05() {
  return (
    <>
      <CentredHeader
        eyebrow="Honest pricing"
        eyebrowY={110}
        headline="Keeping awake stays free."
        headlineY={165}
        size={58}
      />
      <Plan
        x={182}
        y={267}
        w={439}
        h={319}
        eyebrow="Free · forever"
        title={['Everything on this', 'screen']}
        items={[
          'All 75 faces and all six moods',
          'Any length, or no end at all',
          'Presets, history, face studio, sounds',
          'No account, no ads, no tracking',
        ]}
        itemsY={[168, 204, 241, 277]}
      />
      <Plan
        pro
        x={648}
        y={266}
        w={442}
        h={321}
        eyebrow="Pro · optional"
        title={['For many screens']}
        items={[
          'One setup synced to up to 5 screens',
          'Start or stop any screen from one',
          'History across devices, with export',
          'Coming later · keeping awake stays free',
        ]}
        itemsY={[128, 164, 201, 237]}
      />
    </>
  );
}
