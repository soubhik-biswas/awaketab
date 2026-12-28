'use client';

import { AnimatePresence, LazyMotion, MotionConfig } from 'motion/react';
import * as m from 'motion/react-m';
import { PictureInPicture2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { useGlance } from '@/components/tool/context';
import { cn } from '@/lib/utils';

// offer: a session just started where the mini clock opens only with a tap. missed: the browser was asked to open
// it when the tab was left and did not. open: the mini clock is showing, so this tab says so.
export type TMiniChip = 'offer' | 'missed' | 'open';

const features = () => import('motion/react').then((mod) => mod.domAnimation);

const REST = { opacity: 0, y: -8 };
const HERE = { opacity: 1, y: 0, transition: { duration: 0.38, ease: [0.2, 0.8, 0.25, 1] } } as const;
const GONE = { opacity: 0, y: -8, transition: { duration: 0.22, ease: [0.2, 0.8, 0.25, 1] } } as const;

// Where the clock never is: over the bottom bar on a phone, over the top bar on a tablet, and in the free corner
// under the top bar on a desktop.
const PLACE =
  'inset-x-2 bottom-2 min-[600px]:start-10 min-[600px]:end-auto min-[600px]:top-1.5 min-[600px]:bottom-auto min-[600px]:max-w-[calc(100%-80px)] min-[1200px]:start-auto min-[1200px]:end-8 min-[1200px]:top-[72px] min-[1200px]:w-[340px]';

// The tool's side of the mini clock: a one-tap offer, or the line that says it is open. It rests with the controls.
export function MiniChip({
  kind,
  onOpen,
  onDismiss,
  onClose,
}: {
  kind: TMiniChip | null;
  onOpen: () => void;
  onDismiss: () => void;
  onClose: () => void;
}) {
  const g = useGlance();
  const t = useTranslations('surfaces.pip');
  const tm = useTranslations('surfaces.daylight.mini');
  const quiet = !g.hidden && g.panel === 'none';
  const open = kind === 'open';
  const shown = kind !== null && quiet && (open || !g.isSet);
  return (
    <LazyMotion features={features}>
      <MotionConfig reducedMotion="user">
        <AnimatePresence>
          {shown ? (
            <m.div
              key={open ? 'open' : 'offer'}
              role="status"
              initial={REST}
              animate={HERE}
              exit={GONE}
              className={cn(
                'absolute z-(--z-message) flex items-center gap-2.5 rounded-panel bg-sheet py-1 ps-4 pe-1 text-ink shadow-e2',
                !open && 'min-[1440px]:flex-wrap min-[1440px]:py-3 min-[1440px]:pe-3',
                PLACE,
              )}
            >
              <PictureInPicture2 className="size-5 flex-none" strokeWidth={1.75} aria-hidden="true" />
              <span className="min-w-0 flex-1 py-1 text-[15px] leading-[1.3]">
                <strong className="font-semibold">{open ? t('isOpen') : t('offer')}</strong>
                {open ? null : (
                  <span className="mt-1 hidden text-ink-2 min-[1440px]:block">
                    {kind === 'missed' ? t('missedD') : t('offerD')}
                  </span>
                )}
              </span>
              {open ? (
                <Button variant="ghost" aria-label={t('close')} className="text-[15px]" onClick={onClose}>
                  {t('closeShort')}
                </Button>
              ) : (
                <>
                  <Button className="text-[15px] min-[1440px]:order-last min-[1440px]:w-full" onClick={onOpen}>
                    {tm('open')}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t('notNow')}
                    title={t('notNow')}
                    className="min-[1440px]:self-start"
                    onClick={onDismiss}
                  >
                    <X />
                  </Button>
                </>
              )}
            </m.div>
          ) : null}
        </AnimatePresence>
      </MotionConfig>
    </LazyMotion>
  );
}
