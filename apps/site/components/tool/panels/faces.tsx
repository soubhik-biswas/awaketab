'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import { Check, ChevronLeft, Columns2, Heart, RotateCw, Shuffle, Undo2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useResizeObserver } from 'usehooks-ts';
import { WindowLight } from '@/components/daylight/window-light';
import { faceName, type TFaceId } from '@/components/face';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
  FACE_COUNT,
  facesIn,
  FILTERS,
  glanceFace,
  HANDS,
  KINDS,
  searchFaces,
  surpriseFace,
  type TFilter,
} from '@/lib/tool/collections';
import { toggleFavourite, useFavourites } from '@/lib/tool/favourites';
import { toolUi } from '@/lib/tool/ui';
import { cn } from '@/lib/utils';
import { useGlance } from '../context';
import { panelBox } from '../layout';
import { FaceTiles, WallHeading } from './face-tile';
import { StillFace, useMoveFocus, usePicture, WALL } from './mood-kit';
import { PanelHeading, SearchField } from './rows';

const BIG_LIGHT = { '--light-pane': '150px', '--light-bar': '14px' } as CSSProperties;
const OTHERS = 5;

// The faces Surprise me has shown on this visit, so the next one is new.
const lately: TFaceId[] = [];

function typing(el: Element | null): boolean {
  return el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
}

// The lit wall behind the faces. The light stays in view while the faces scroll over it.
function Wall({
  p,
  className,
  width,
  children,
}: {
  p: number;
  className?: string;
  width: number;
  children: ReactNode;
}) {
  const g = useGlance();
  return (
    <div className={cn('relative isolate -mx-(--pad) overflow-clip px-(--pad)', WALL, className)} style={BIG_LIGHT}>
      <div aria-hidden="true" className="absolute inset-0 -z-1">
        <div className="sticky top-0" style={{ height: g.H, '--w': `${width + 48}px` } as CSSProperties}>
          <WindowLight p={p} />
        </div>
      </div>
      {children}
    </div>
  );
}

// The face on the timer, with what can be done with it.
function NowBlock({
  before,
  face,
  spread,
  children,
}: {
  before?: string;
  face: TFaceId;
  spread: boolean;
  children: ReactNode;
}) {
  const g = useGlance();
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 pt-3 pb-3">
      <h3 className="m-0 type-lead leading-tight [overflow-wrap:anywhere]">
        {before ? <span className="text-ink-2">{before} </span> : null}
        {g.faceName(face)}
      </h3>
      <p className="col-span-full m-0 type-small text-ink-2 min-[1200px]:col-span-1">{g.tf(`blurb.${face}`)}</p>
      <div
        className={cn(
          'flex flex-wrap gap-1 min-[1200px]:col-start-2 min-[1200px]:row-span-2 min-[1200px]:row-start-1 min-[1200px]:flex-nowrap',
          spread
            ? 'col-span-full mt-2 min-[1200px]:col-span-1 min-[1200px]:mt-0'
            : '-me-2 col-start-2 row-start-1 min-[1200px]:me-0',
        )}
      >
        {children}
      </div>
    </div>
  );
}

function Failed({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations('tool.daylight.mood');
  return (
    <div
      role="alert"
      className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-control bg-sheet p-4 shadow-e1"
    >
      <span className="min-w-0 flex-1 type-body">{t('faces.failed')}</span>
      <Button variant="secondary" onClick={onRetry}>
        <RotateCw className="size-5" strokeWidth={1.75} aria-hidden="true" />
        {t('tryAgain')}
      </Button>
    </div>
  );
}

interface ICompare {
  a: TFaceId;
  b: TFaceId;
  others: readonly TFaceId[];
}

function Compare({
  pair,
  width,
  tries,
  onFail,
  onOther,
  onBack,
}: {
  pair: ICompare;
  width: number;
  tries: number;
  onFail: () => void;
  onOther: (face: TFaceId) => void;
  onBack: () => void;
}) {
  const g = useGlance();
  const t = useTranslations('tool.daylight.mood');
  const picture = usePicture();
  const root = useRef<HTMLDivElement>(null);
  const moveFocus = useMoveFocus(root);
  const size = Math.max(80, Math.floor((width - (g.W >= 1200 ? 32 : 16)) / 2));
  const heading = t('faces.compareWith', { name: g.faceName(pair.a) });
  return (
    <div ref={root}>
      <Button variant="ghost" data-go="all" onClick={onBack} className="-ms-3 my-2">
        <ChevronLeft className="size-5" strokeWidth={1.75} aria-hidden="true" />
        {t('faces.all')}
      </Button>
      <Wall p={0.46} width={width} className="grid grid-cols-2 gap-x-4 pt-4 pb-5 min-[1200px]:gap-x-8">
        {([pair.a, pair.b] as const).map((face, i) => (
          <div key={i} className="row-span-4 grid min-w-0 grid-rows-subgrid content-start justify-items-start gap-y-1">
            <span key={face} className="transition-opacity duration-quick ease-out starting:opacity-0">
              <StillFace face={face} size={size} {...picture} />
            </span>
            <h3 className="m-0 type-subhead leading-tight [overflow-wrap:anywhere]">{g.faceName(face)}</h3>
            <p className="m-0 type-small text-ink">{g.tf(`blurb.${face}`)}</p>
            {face === g.face ? (
              <p
                tabIndex={-1}
                data-using=""
                className="m-0 mt-3 flex min-h-11 items-center gap-2 type-small font-semibold outline-none"
              >
                <Check className="size-5 flex-none" strokeWidth={2.5} aria-hidden="true" />
                {t('faces.using')}
              </p>
            ) : (
              <Button
                variant="secondary"
                onClick={() => {
                  g.a.setFace(face);
                  moveFocus('[data-using]');
                }}
                className="mt-3 px-3 whitespace-normal"
              >
                {t('faces.use', { name: g.faceName(face) })}
              </Button>
            )}
          </div>
        ))}
      </Wall>
      <PanelHeading>{heading}</PanelHeading>
      <FaceTiles
        row
        faces={pair.others}
        value={pair.b}
        label={heading}
        onPick={onOther}
        width={width}
        tries={tries}
        onFail={onFail}
      />
    </div>
  );
}

export function FacesPanel() {
  const g = useGlance();
  const { t: tg, face, ui, settings } = g;
  const t = useTranslations('tool.daylight.mood');
  const favourites = useFavourites();
  const [query, setQuery] = useState('');
  const [from, setFrom] = useState<TFaceId | null>(null);
  const [pair, setPair] = useState<ICompare | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const moveFocus = useMoveFocus(root);

  const box = panelBox('faces', g.W, g.H);
  const guess = box?.kind === 'side' ? Math.min(box.size, g.W - 40) - 48 : g.W - 40;
  const { width = guess } = useResizeObserver({ ref: root as RefObject<HTMLDivElement> });
  const wide = g.W >= 1200;

  const { filter } = ui;
  const loved = favourites.includes(face);
  const search = query.trim();
  const found = useMemo(
    () => searchFaces(search, (id) => `${g.faceName(id)} ${faceName(id)} ${g.tf(`blurb.${id}`)}`),
    [search, g],
  );
  const onFail = useCallback(() => {
    setFailed(true);
  }, []);
  const retry = () => {
    setFailed(false);
    setTries((n) => n + 1);
  };

  useEffect(() => {
    if (!settings.oneKeys) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || typing(document.activeElement))
        return;
      const field = root.current?.querySelector<HTMLElement>('[role="searchbox"]');
      if (!field) return;
      e.preventDefault();
      field.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [settings.oneKeys]);

  const pick = (next: TFaceId) => {
    setFrom(null);
    if (next !== face) g.a.setFace(next);
  };
  const surprise = () => {
    if (lately.at(-1) !== face) lately.push(face);
    const next = surpriseFace(lately);
    lately.push(next);
    lately.splice(0, Math.max(0, lately.length - 20));
    setFrom((was) => was ?? face);
    g.a.setFace(next);
  };
  const compare = () => {
    const others = [
      ...new Set([...favourites, ...g.history.map((item) => glanceFace(item.face)), ...facesIn('featured', [])]),
    ]
      .filter((id) => id !== face)
      .slice(0, OTHERS);
    const [b] = others;
    if (!b) return;
    setPair({ a: face, b, others });
    moveFocus('[data-go="all"]');
  };

  if (pair)
    return (
      <div ref={root}>
        {failed ? <Failed onRetry={retry} /> : null}
        <Compare
          pair={pair}
          width={width}
          tries={tries}
          onFail={onFail}
          onOther={(b) => {
            setPair({ ...pair, b });
          }}
          onBack={() => {
            setPair(null);
            moveFocus('[data-go="compare"]');
          }}
        />
      </div>
    );

  const tiles = (faces: readonly TFaceId[], label: string) => (
    <FaceTiles
      faces={faces}
      value={face}
      label={label}
      onPick={pick}
      width={width}
      favourites={favourites}
      tries={tries}
      onFail={onFail}
    />
  );
  const filterName = (id: TFilter) => (id === 'favourites' ? t('faces.favourites') : tg(`faces.filter.${id}`));
  const loveLabel = t(loved ? 'faces.isFavourite' : 'faces.add');
  const none = search !== '' && found.length === 0;
  const empty = search === '' && filter === 'favourites' && favourites.length === 0;

  return (
    <div ref={root}>
      {from ? (
        <NowBlock before={t('faces.howAbout')} face={face} spread>
          <Button variant="secondary" onClick={surprise}>
            <Shuffle className="size-5" strokeWidth={1.75} aria-hidden="true" />
            {t('faces.another')}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              g.a.setFace(from);
              setFrom(null);
              moveFocus('[data-go="surprise"]');
            }}
          >
            <Undo2 className="size-5" strokeWidth={1.75} aria-hidden="true" />
            {t('faces.backTo', { name: g.faceName(from) })}
          </Button>
        </NowBlock>
      ) : (
        <NowBlock face={face} spread={false}>
          <Button
            variant="ghost"
            size={wide ? 'default' : 'icon'}
            aria-pressed={loved}
            aria-label={wide ? undefined : loveLabel}
            onClick={() => {
              toggleFavourite(face);
            }}
            className="aria-pressed:bg-transparent aria-pressed:text-ink aria-pressed:hover:bg-ink/9"
          >
            <Heart className={cn('size-5', loved && 'fill-current')} strokeWidth={1.75} aria-hidden="true" />
            {wide ? loveLabel : null}
          </Button>
          <Button
            variant="ghost"
            size={wide ? 'default' : 'icon'}
            data-go="compare"
            aria-label={wide ? undefined : t('faces.compare')}
            onClick={compare}
          >
            <Columns2 className="size-5" strokeWidth={1.75} aria-hidden="true" />
            {wide ? t('faces.compare') : null}
          </Button>
        </NowBlock>
      )}

      <div className="flex flex-wrap gap-2">
        <div className="min-w-[150px] flex-1">
          <SearchField label={tg('faces.search', { n: FACE_COUNT })} value={query} onChange={setQuery} />
        </div>
        <Button variant="secondary" data-go="surprise" onClick={surprise} className="max-[600px]:flex-auto">
          <Shuffle className="size-5" strokeWidth={1.75} aria-hidden="true" />
          {t('faces.surprise')}
        </Button>
      </div>

      <p role="status" className={cn('m-0 type-small', search && !none ? 'flex min-h-14 items-center' : 'sr-only')}>
        {none ? t('faces.none', { q: search }) : search ? t('faces.found', { n: found.length, q: search }) : null}
      </p>
      {search ? null : (
        <div className="-mx-(--pad) overflow-x-auto px-(--pad) py-3 [scrollbar-width:none]">
          <ToggleGroup
            type="single"
            value={filter}
            onValueChange={(next) => {
              const hit = FILTERS.find((id) => id === next);
              if (hit) toolUi.set({ filter: hit });
            }}
            aria-label={t('faces.group')}
            className={cn(wide ? 'flex-wrap' : 'max-w-none flex-nowrap')}
          >
            {FILTERS.map((id) => {
              const n = facesIn(id, favourites).length;
              return (
                <ToggleGroupItem
                  key={id}
                  value={id}
                  aria-label={t('faces.count', { name: filterName(id), n })}
                  className="flex-none px-3 min-[1200px]:px-2"
                >
                  {filterName(id)}
                  <span className="opacity-80">{n}</span>
                </ToggleGroupItem>
              );
            })}
          </ToggleGroup>
        </div>
      )}

      {none ? (
        <div className="py-6">
          <p aria-hidden="true" className="m-0 type-lead leading-tight [overflow-wrap:anywhere]">
            {t('faces.none', { q: search })}
          </p>
          <p className="m-0 mt-1 mb-4 type-body text-ink-2">{t('faces.noneHelp')}</p>
          <Button
            variant="secondary"
            onClick={() => {
              setQuery('');
              toolUi.set({ filter: 'all' });
              moveFocus('[role="searchbox"]');
            }}
          >
            {t('faces.showAll', { n: FACE_COUNT })}
          </Button>
          <PanelHeading>{t('faces.hands')}</PanelHeading>
        </div>
      ) : null}

      {empty ? (
        <div className="py-6">
          <p className="m-0 type-lead leading-tight">{t('faces.empty')}</p>
          <p className="m-0 mt-1 mb-4 type-body text-ink-2">{t('faces.emptyHelp')}</p>
          <Button
            variant="secondary"
            onClick={() => {
              toggleFavourite(face);
              moveFocus(`[data-face-tile="${face}"]`);
            }}
            className="whitespace-normal"
          >
            <Heart className="size-5" strokeWidth={1.75} aria-hidden="true" />
            {t('faces.addThis', { name: g.faceName(face) })}
          </Button>
        </div>
      ) : (
        <Wall p={0.3} width={width} className="-mb-6 pt-3 pb-8">
          {failed ? <Failed onRetry={retry} /> : null}
          {none
            ? tiles(HANDS, t('faces.hands'))
            : search
              ? tiles(found, t('faces.results'))
              : filter === 'all'
                ? KINDS.map((kind) => {
                    const faces = facesIn(kind, favourites);
                    return (
                      <div key={kind} className="[&+&]:mt-6">
                        <WallHeading count={faces.length}>{filterName(kind)}</WallHeading>
                        {tiles(faces, filterName(kind))}
                      </div>
                    );
                  })
                : tiles(facesIn(filter, favourites), filterName(filter))}
        </Wall>
      )}
    </div>
  );
}
