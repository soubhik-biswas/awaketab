'use client';

import { Sign } from '@/components/daylight/sign';
import type { TFaceId } from '@/components/face';
import type { TVibe } from '@/lib/tool/settings';
import { cardOf, dial, FaceAt, OgText, READY, type TTone, VibeTile } from './kit';

function RingOg({ tone }: { tone: TTone }) {
  return (
    <>
      <OgText
        tone={tone}
        eyebrow="The clock that keeps your screen on"
        line1="Keep this"
        line2="screen awake."
        footer="Free · no install · no account"
      />
      <FaceAt face="ring" theme={tone} cx={910} cy={310} size={dial(376)} />
    </>
  );
}

export const Og01 = () => <RingOg tone="light" />;
export const Og02 = () => <RingOg tone="dark" />;

const OG03: readonly (readonly TFaceId[])[] = [
  ['aurora', 'flip', 'liquid'],
  ['chrono', 'eclipse', 'neon'],
  ['halo', 'glass', 'moon'],
];

export function Og03() {
  const xs = [737, 902, 1069];
  const ys = [134, 300, 466];
  return (
    <>
      <OgText
        tone="light"
        eyebrow="Clock faces"
        line1="75 clocks."
        line2="All of them free."
        footer="Analog, digital, ambient"
      />
      {OG03.map((row, r) =>
        row.map((id, c) => (
          <FaceAt key={id} face={id} theme="light" cx={xs[c] ?? 0} cy={ys[r] ?? 0} size={cardOf(138)} />
        )),
      )}
    </>
  );
}

const DEVICES: readonly { face: TFaceId; title: string; sub: string; on: boolean }[] = [
  { face: 'ring', title: 'This laptop', sub: 'Awake until 11:42 AM', on: true },
  { face: 'halo', title: 'Kitchen iPad', sub: '38 min left', on: true },
  { face: 'bold', title: 'Living-room TV', sub: 'Asleep · last used yesterday', on: false },
];

export function Og04() {
  return (
    <>
      <OgText
        tone="dark"
        eyebrow="AwakeTab Pro, optional"
        line1="One setup."
        line2="Every screen."
        footer="Keeping awake stays free"
      />
      {DEVICES.map((d, i) => (
        <div
          key={d.title}
          className="absolute left-[720px] h-[104px] w-[420px] rounded-panel border border-line bg-sheet shadow-e2"
          style={{ top: [110, 228, 346][i] }}
        >
          <FaceAt face={d.face} theme="dark" cx={55} cy={51} size={64} />
          <div className="absolute top-7 left-[108px] flex flex-col gap-1">
            <strong className="text-[19px] leading-tight font-semibold">{d.title}</strong>
            <span className="text-[16px] leading-tight text-ink-2">{d.sub}</span>
          </div>
          <Sign state={d.on ? 'running' : 'ended'} className="absolute top-10 right-6 size-6" />
        </div>
      ))}
    </>
  );
}

export function Og07() {
  return (
    <>
      <OgText
        tone="light"
        eyebrow="A shared setup"
        line1="Someone sent"
        line2="you a ready clock."
        footer="Opens ready to start"
      />
      <FaceAt face="flip" theme="light" {...READY} total={2700} remain={2700} cx={930} cy={302} size={400} />
    </>
  );
}

const OG08: readonly { vibe: TVibe; label: string }[] = [
  { vibe: 'aurora', label: 'Aurora' },
  { vibe: 'night', label: 'Night sky' },
  { vibe: 'rain', label: 'Rain on glass' },
  { vibe: 'sunset', label: 'Sunset' },
  { vibe: 'lava', label: 'Lava lamp' },
  { vibe: 'calm', label: 'Calm' },
];

export function Og08() {
  return (
    <>
      <OgText
        tone="light"
        eyebrow="Mood"
        line1="Set the mood."
        line2="Six backgrounds."
        footer="Free, like the clocks"
      />
      {OG08.map((v, i) => (
        <VibeTile
          key={v.vibe}
          vibe={v.vibe}
          label={v.label}
          x={[667, 832, 995][i % 3] ?? 0}
          y={i < 3 ? 80 : 325}
          w={148}
          h={228}
          fs={15}
          inset={12}
        />
      ))}
    </>
  );
}
