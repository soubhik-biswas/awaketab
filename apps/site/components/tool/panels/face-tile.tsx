'use client';

import { memo, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Heart } from 'lucide-react';
import { RadioGroup as Radio } from 'radix-ui';
import { useTranslations } from 'next-intl';
import { isFaceId, type TFaceId } from '@/components/face';
import { loadedFace, loadFace } from '@/components/face/registry';
import { RadioGroup } from '@/components/ui/radio-group';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { useGlance } from '../context';
import { StillFace, Tick, usePicture, type IPicture } from './mood-kit';

type TLoad = 'waiting' | 'ready' | 'failed';

// A face is fetched and drawn when its tile comes near the part of the panel that can be seen.
function useFaceLoad(face: TFaceId, tries: number, onFail: () => void) {
  const ref = useRef<HTMLButtonElement>(null);
  const [near, setNear] = useState(false);
  const [load, setLoad] = useState<TLoad>(() => (loadedFace(face) ? 'ready' : 'waiting'));
  const fail = useRef(onFail);
  useEffect(() => {
    fail.current = onFail;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const watch = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setNear(true);
        watch.disconnect();
      },
      { root: el.closest('[data-panel-body]'), rootMargin: '300px 0px' },
    );
    watch.observe(el);
    return () => {
      watch.disconnect();
    };
  }, []);
  useEffect(() => {
    if (!near) return;
    let alive = true;
    loadFace(face).then(
      () => {
        if (alive) setLoad('ready');
      },
      () => {
        if (!alive) return;
        setLoad('failed');
        fail.current();
      },
    );
    return () => {
      alive = false;
    };
  }, [face, near, tries]);
  return { ref, near, load };
}

interface IFaceTileProps {
  face: TFaceId;
  name: string;
  // The heart is drawn and read out only where favourites are marked.
  loved: string | null;
  on: boolean;
  size: number;
  small: boolean;
  wide: boolean;
  tries: number;
  onFail: () => void;
  picture: IPicture;
}

const FaceTile = memo(function FaceTile({
  face,
  name,
  loved,
  on,
  size,
  small,
  wide,
  tries,
  onFail,
  picture,
}: IFaceTileProps) {
  const { ref, near, load } = useFaceLoad(face, tries, onFail);
  return (
    <Radio.Item
      ref={ref}
      value={face}
      data-face-tile={face}
      aria-label={loved ? `${name}, ${loved}` : name}
      className="group/face flex min-w-0 cursor-pointer flex-col rounded-control border-0 bg-transparent p-0 text-center text-ink [contain-intrinsic-size:auto_180px] [content-visibility:auto]"
    >
      <span
        className={cn(
          'relative grid w-full place-items-center overflow-hidden rounded-control transition-shadow duration-quick ease-out group-data-[state=checked]/face:inset-ring-[3px] group-data-[state=checked]/face:inset-ring-ink group-data-[state=unchecked]/face:group-hover/face:inset-ring-2 group-data-[state=unchecked]/face:group-hover/face:inset-ring-edge',
          small ? 'px-1 pt-2 pb-1' : wide ? 'px-3 pt-3 pb-2' : 'px-1 pt-2 pb-1',
        )}
      >
        <span className="grid place-items-center" style={{ width: size, height: Math.round(size * 0.875) }}>
          {near && load === 'ready' ? (
            <span className="transition-opacity duration-quick ease-out starting:opacity-0">
              <StillFace face={face} size={size} {...picture} />
            </span>
          ) : load === 'failed' ? (
            <span className="size-full rounded-control border-[1.5px] border-dashed border-edge" />
          ) : (
            <span className="size-full transition-opacity delay-300 duration-quick starting:opacity-0">
              <Skeleton className="size-full rounded-control" />
            </span>
          )}
        </span>
        {on ? <Tick small={small} /> : null}
      </span>
      <span className="flex min-h-7 w-full items-center justify-center gap-1.5 px-1 py-1 type-small leading-tight font-medium group-data-[state=checked]/face:font-bold">
        <span className="min-w-0 hyphens-auto [overflow-wrap:anywhere]">{name}</span>
        {loved ? <Heart className="size-3.5 flex-none fill-current" strokeWidth={1.75} aria-hidden="true" /> : null}
      </span>
    </Radio.Item>
  );
});

interface IFaceTilesProps {
  faces: readonly TFaceId[];
  value: TFaceId;
  label: string;
  onPick: (face: TFaceId) => void;
  // The width the tiles share.
  width: number;
  favourites?: readonly TFaceId[];
  row?: boolean;
  tries: number;
  onFail: () => void;
}

const GAP = 8;

// Left and Right step through the faces, Up and Down move by a row, and Enter keeps the face and closes the panel.
export function FaceTiles({
  faces,
  value,
  label,
  onPick,
  width,
  favourites,
  row = false,
  tries,
  onFail,
}: IFaceTilesProps) {
  const g = useGlance();
  const t = useTranslations('tool.daylight.mood');
  const picture = usePicture();
  const wide = g.W >= 1200;
  const columns = row ? 5 : wide ? 4 : 3;
  const gap = wide ? 12 : GAP;
  const inset = wide && !row ? 24 : GAP;
  const size = Math.max(40, Math.floor((width - gap * (columns - 1)) / columns) - inset);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const active = document.activeElement;
    const tiles = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')];
    const at = tiles.findIndex((tile) => tile === active);
    const face = tiles[at]?.dataset.faceTile;
    if (e.key === 'Enter' && !row) {
      if (!isFaceId(face)) return;
      e.preventDefault();
      if (face !== value) onPick(face);
      g.a.close();
      return;
    }
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const to = tiles[at + (e.key === 'ArrowDown' ? columns : -columns)];
    const next = to?.dataset.faceTile;
    if (at < 0 || !to || !isFaceId(next)) return;
    to.focus();
    onPick(next);
  };

  return (
    <RadioGroup
      value={value}
      onValueChange={(next) => {
        if (isFaceId(next)) onPick(next);
      }}
      orientation="horizontal"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn('gap-x-2 gap-y-3', wide && 'gap-x-3 gap-y-4', row && 'gap-y-2')}
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {faces.map((face) => (
        <FaceTile
          key={face}
          face={face}
          name={g.faceName(face)}
          loved={favourites?.includes(face) ? t('loved') : null}
          on={face === value}
          size={size}
          small={row}
          wide={wide}
          tries={tries}
          onFail={onFail}
          picture={picture}
        />
      ))}
    </RadioGroup>
  );
}

export function WallHeading({ children, count }: { children: ReactNode; count?: number }) {
  return (
    <h3 className="m-0 mt-6 mb-2 type-subhead first:mt-1">
      {children}
      {count === undefined ? null : <span className="ms-1.5 opacity-80">{count}</span>}
    </h3>
  );
}
