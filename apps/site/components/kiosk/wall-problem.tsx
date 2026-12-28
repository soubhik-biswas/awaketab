'use client';

import { Play, RotateCcw, Video } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { StateLine } from '@/components/embed/state-line';
import { WallPanel } from '@/components/kiosk/wall-panel';
import { useLowBattery } from '@/components/tool/hooks';
import { Button } from '@/components/ui/button';
import { formatTime } from '@/lib/format';
import { shortDuration, type ISurfaceView } from '@/lib/surfaces/session';
import { useWake, wake } from '@/lib/wake';

export type TWallProblem = 'needsyou' | 'paused' | 'blocked' | 'unsupported';
type TReason = 'battery' | 'unknown' | 'insecure' | 'policy';

export function wallProblem(view: ISurfaceView): TWallProblem | null {
  const s = view.wake;
  return s === 'needsyou' || s === 'paused' || s === 'blocked' || s === 'unsupported' ? s : null;
}

function useReason(): TReason {
  const { advice } = useWake();
  const low = useLowBattery();
  if (advice === 'insecure_context') return 'insecure';
  if (advice === 'permissions_policy' || advice === 'iframe_no_allow') return 'policy';
  return low ? 'battery' : 'unknown';
}

export interface IWallProblemProps {
  problem: TWallProblem;
  view: ISurfaceView;
  // The wall's own message, kept small below for visitors.
  kept: string;
  onFix: () => void;
}

// What stands in the message's place while the screen may go dark: the status, why, and the one button that helps.
export function WallProblem({ problem, view, kept, onFix }: IWallProblemProps) {
  const t = useTranslations('surfaces.wall');
  const ts = useTranslations('surfaces');
  const tg = useTranslations('tool.glance');
  const reason = useReason();
  const words: Record<TWallProblem, string> = {
    needsyou: tg('pill.needsyou'),
    paused: view.indef ? tg('pill.pausedOpen') : tg('pill.paused', { dur: shortDuration(view.remain, ts) }),
    blocked: tg('pill.blocked', { reason: tg(`reason.${reason}`) }),
    unsupported: tg('pill.unsupported'),
  };
  return (
    <>
      <StateLine state={problem} text={words[problem]} className="wall-status" />
      <p className="wall-reason">{t(problem === 'blocked' ? `why.${reason}` : `why.${problem}`)}</p>
      <div className="wall-act">
        {problem === 'blocked' ? (
          <Button type="button" size="lg" onClick={onFix}>
            {t('seeFix')}
          </Button>
        ) : problem === 'unsupported' ? (
          <Button type="button" size="lg" onClick={() => wake.useFallback()}>
            <Video aria-hidden="true" />
            {t('useVideo')}
          </Button>
        ) : (
          <Button type="button" size="lg" onClick={() => wake.resume()}>
            <Play className="fill-current" aria-hidden="true" />
            {t('resume')}
          </Button>
        )}
      </div>
      {kept ? <p className="wall-kept">{kept}</p> : null}
    </>
  );
}

export interface IWallFixProps {
  open: boolean;
  fmt: 12 | 24;
  onClose: () => void;
}

// The fix, on the wall itself: a shared screen has nobody to open another page and find the way back.
export function WallFix({ open, fmt, onClose }: IWallFixProps) {
  const t = useTranslations('surfaces.wall');
  const locale = useLocale();
  const reason = useReason();
  const { checkedAt } = useWake();
  return (
    <WallPanel
      open={open}
      title={t('fixTitle')}
      body={t(`fix.${reason}`)}
      note={checkedAt ? t('checked', { time: formatTime(checkedAt, locale, fmt) }) : null}
      onClose={onClose}
    >
      <Button type="button" size="md" onClick={() => wake.checkAgain()}>
        <RotateCcw aria-hidden="true" />
        {t('tryAgain')}
      </Button>
      <Button type="button" variant="secondary" size="md" onClick={onClose}>
        {t('back')}
      </Button>
    </WallPanel>
  );
}
