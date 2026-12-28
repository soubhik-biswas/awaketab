import { useTranslations } from 'next-intl';
import { shortDuration, type ISurfaceView } from '@/lib/surfaces/session';
import { clockUntil } from '@/lib/tool/clock';
import type { TToolLang } from '@/lib/tool/strings';
import type { TBlockReason } from '@/lib/tool/ui';
import type { IWakeSnapshot } from '@/lib/wake';

export const DOT = ' · ';

export interface IWordsAt {
  now: number;
  lang: TToolLang;
  fmt: 12 | 24;
  reason?: TBlockReason;
}

export interface ISurfaceWords {
  // The timer's own status words: "Awake · until 12:26 PM".
  status: string;
  until: string | null;
  // "38 min", "1 h 20 min".
  left: string;
}

export function blockReason(advice: IWakeSnapshot['advice'], lowBattery: boolean): TBlockReason {
  if (advice === 'insecure_context') return 'insecure';
  if (advice === 'permissions_policy' || advice === 'iframe_no_allow') return 'policy';
  return lowBattery ? 'battery' : 'unknown';
}

// The mini clock and the widgets say what the timer says, in the same words.
export function useSurfaceWords(): (view: ISurfaceView, at: IWordsAt) => ISurfaceWords {
  const t = useTranslations('tool.glance');
  const tw = useTranslations('tool.when');
  const ts = useTranslations('surfaces');
  return (view, { now, lang, fmt, reason = 'unknown' }) => {
    const until =
      view.endsAt === null ? null : clockUntil(view.endsAt, now, lang, fmt, (time) => tw('tomorrow', { time }));
    const left = shortDuration(view.remain, ts);
    const status = (() => {
      switch (view.label) {
        case 'awake':
          return until ? t('pill.awake', { time: until }) : t('pill.awakeOpen');
        case 'fallback':
          return until ? t('pill.fallback', { time: until }) : t('pill.fallbackOpen');
        case 'paused':
          return view.indef ? t('pill.pausedOpen') : t('pill.paused', { dur: left });
        case 'hidden':
        case 'needsyou':
          return t('pill.needsyou');
        case 'blocked':
          return t('pill.blocked', { reason: t(`reason.${reason}`) });
        case 'ended':
          return view.endedAt ? t('pill.ended', { time: view.endedAt }) : ts('status.ended');
        case 'starting':
          return t('pill.starting');
        case 'unsupported':
          return t('pill.unsupported');
        default:
          return t('pill.idle');
      }
    })();
    return { status, until, left };
  };
}
