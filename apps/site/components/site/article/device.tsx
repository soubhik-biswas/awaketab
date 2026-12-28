import { Lock } from 'lucide-react';
import type { ReactNode } from 'react';
import { Sign } from '@/components/daylight/sign';
import { WindowLight } from '@/components/daylight/window-light';
import { cn } from '@/lib/utils';
import { SiteFace } from '../site-face';

export type TDevice = 'phone' | 'tablet' | 'laptop';

// A picture of the timer at 38:12, standing still.
export function StillFace({
  face,
  size,
  phoneSize,
  tabletSize,
}: {
  face: string;
  size: number;
  phoneSize?: number;
  tabletSize?: number;
}) {
  return (
    <SiteFace
      face={face}
      size={size}
      total={3600}
      remain={2292}
      state="running"
      motion="off"
      bare
      {...(phoneSize ? { phoneSize } : {})}
      {...(tabletSize ? { tabletSize } : {})}
    />
  );
}

function Screen({ face, words, size, phoneSize }: { face: string; words: string; size: number; phoneSize: number }) {
  return (
    <div className="at-screen h-full">
      <WindowLight p={0.4} glow={0.9} />
      <div className="relative z-1 flex h-full flex-col items-center justify-center gap-4 px-3 py-4">
        <p className="m-0 flex items-center gap-[.5em] text-center type-caption font-semibold min-[700px]:type-small min-[700px]:font-semibold">
          <Sign state="running" />
          <span>{words}</span>
        </p>
        <StillFace face={face} size={size} phoneSize={phoneSize} />
      </div>
    </div>
  );
}

const FRAME = 'overflow-hidden border-8 border-ink dark:border-line';

// AwakeTab on the device the page is about, standing on the lower edge of the opening.
export function Device({ kind, face = 'ring', words }: { kind: TDevice; face?: string; words: string }) {
  const screen =
    kind === 'phone' ? (
      <div
        className={cn(
          FRAME,
          'mx-auto h-[340px] w-[248px] rounded-t-[40px] border-b-0 shadow-e3 min-[700px]:h-[460px] min-[700px]:w-[280px] min-[1200px]:h-[500px] min-[1200px]:w-[300px]',
        )}
      >
        <Screen face={face} words={words} size={236} phoneSize={208} />
      </div>
    ) : kind === 'tablet' ? (
      <div
        className={cn(
          FRAME,
          'mx-auto h-[260px] w-full max-w-[460px] rounded-t-sheet border-b-0 shadow-e3 min-[700px]:h-[380px]',
        )}
      >
        <Screen face={face} words={words} size={290} phoneSize={196} />
      </div>
    ) : (
      <Laptop>
        <Screen face={face} words={words} size={236} phoneSize={176} />
      </Laptop>
    );
  return <div aria-hidden="true">{screen}</div>;
}

function Laptop({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[460px]">
      <div className={cn(FRAME, 'mx-[6%] aspect-[16/10.5] rounded-t-panel')}>{children}</div>
      <div className="h-3.5 rounded-b-control bg-edge shadow-e2" />
    </div>
  );
}

// A tablet in the kitchen: the recipe on one half, AwakeTab on the other.
export function RecipeTablet({
  name,
  now,
  next,
  words,
  caption,
}: Record<'name' | 'now' | 'next' | 'words' | 'caption', string>) {
  return (
    <figure className="m-0 grid gap-4">
      <div
        aria-hidden="true"
        className={cn(
          FRAME,
          'grid aspect-[4/3] grid-cols-2 rounded-panel bg-sheet shadow-e3 min-[1200px]:aspect-[16/10]',
        )}
      >
        <div className="flex flex-col gap-2 p-4 type-small min-[600px]:p-8 min-[600px]:type-body">
          <strong className="font-semibold">{name}</strong>
          <span>{now}</span>
          <span className="text-ink-2">{next}</span>
        </div>
        <Screen face="bold" words={words} size={234} phoneSize={128} />
      </div>
      <figcaption className="text-center type-small text-ink-2">{caption}</figcaption>
    </figure>
  );
}

// A laptop whose screen went dark and locked, for the list of fixes.
export function DarkLaptop() {
  return (
    <div aria-hidden="true" className="mx-auto w-full max-w-[272px]">
      <div className="mx-[9%] flex aspect-[16/10.5] items-center justify-center rounded-t-control border-[6px] border-ink bg-ink text-on-ink dark:border-line dark:bg-well dark:text-ink-2">
        <Lock className="size-6" strokeWidth={1.75} />
      </div>
      <div className="h-3 rounded-b-key bg-edge shadow-e2" />
    </div>
  );
}
