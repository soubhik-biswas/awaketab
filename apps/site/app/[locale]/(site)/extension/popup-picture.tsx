import { Puzzle } from 'lucide-react';
import { Mark } from '@/components/brand/mark';
import { Sign } from '@/components/daylight/sign';
import { SiteFace } from '@/components/site/site-face';
import { cn } from '@/lib/utils';

const BADGE = {
  awake: 'bg-awake',
  paused: 'bg-paused',
  blocked: 'bg-blocked',
} as const;

// The toolbar icon with the number or sign the extension puts on it.
export function ToolbarIcon({
  text,
  tone,
  large = false,
}: {
  text?: string;
  tone?: keyof typeof BADGE;
  large?: boolean;
}) {
  return (
    <span aria-hidden="true" className={cn('inline-flex', large ? 'pe-4 pb-4' : 'p-2')}>
      <span className="relative block">
        <Mark size={large ? 48 : 22} tone="auto" lampState="off" label="" />
        {text && tone && (
          <b
            className={cn(
              'absolute -end-2.5 -bottom-2 rounded-[5px] px-1 text-center font-bold text-sheet',
              large ? 'min-w-7 text-[15px] leading-[22px]' : 'min-w-5 text-[13px] leading-4',
              BADGE[tone],
            )}
          >
            {text}
          </b>
        )}
      </span>
    </span>
  );
}

const HEAD = ['62%', '44%', '70%', '52%', '38%', '58%'];
const BODY = ['30%', '42%', '26%', '48%', '36%'];
const CELLS = Array.from({ length: 72 }, (_, i) =>
  i < 6 || i % 6 === 0 ? (HEAD[i % 6] ?? '50%') : (BODY[(i * 7) % 5] ?? '30%'),
);

// One picture: a spreadsheet in front, the minutes on the toolbar and the open popup with its clock.
export function PopupPicture({ label, tab, status }: { label: string; tab: string; status: string }) {
  return (
    <div role="img" aria-label={label} className="relative h-101 self-end overflow-hidden min-[1000px]:h-110">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -bottom-3 overflow-hidden rounded-t-panel border-[1.5px] border-edge bg-sheet"
      >
        <div className="flex h-14 items-center gap-3 border-b border-line bg-well px-3">
          <span className="min-w-0 flex-1 truncate type-small font-medium">{tab}</span>
          <Puzzle className="size-5 flex-none" strokeWidth={1.75} />
          <ToolbarIcon text="38" tone="awake" />
        </div>
        <div className="grid grid-cols-6">
          {CELLS.map((width, i) => (
            <i key={i} className="h-11 border-e border-b border-line px-2 pt-4.5">
              <span className="block h-2 rounded-[4px] bg-line" style={{ width }} />
            </i>
          ))}
        </div>
        <div className="absolute end-3 top-16 grid h-105 w-72 content-start justify-items-center gap-4 rounded-control bg-wall-hi p-5 shadow-e3 [--hole:var(--wall-hi)] min-[600px]:end-8 min-[1000px]:h-120 min-[1000px]:w-82 [.oled_&]:border [.oled_&]:border-edge">
          <span className="flex items-center gap-2 justify-self-start text-[19px] leading-none font-bold tracking-[-0.02em]">
            <Mark size={24} tone="auto" lampState="off" label="" />
            <span>
              Awake<span className="font-medium">Tab</span>
            </span>
          </span>
          <span className="flex items-center gap-2 type-lead font-semibold">
            <Sign state="running" />
            {status}
          </span>
          <SiteFace
            face="ring"
            size={288}
            tabletSize={248}
            phoneSize={248}
            total={3600}
            remain={2292}
            state="running"
            motion="off"
            bare
          />
        </div>
      </div>
    </div>
  );
}
