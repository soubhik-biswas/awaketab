'use client';

import { useState, type ReactNode } from 'react';
import { PanelsTopLeft, RefreshCw, Video, WifiOff, X, type LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { sendFeedback, RATINGS } from '@/lib/tool/feedback';
import type { TRating } from '@/lib/tool/ui';
import { cn } from '@/lib/utils';
import { useGlance, type TBannerKind } from './context';

const THANKS_MS = 2500;

function CloseMessage({ kind }: { kind: TBannerKind }) {
  const g = useGlance();
  const t = useTranslations('tool.daylight.timer');
  return (
    <Button variant="ghost" size="icon" aria-label={t('closeMessage')} onClick={() => g.closeBanner(kind)}>
      <X strokeWidth={1.75} aria-hidden="true" />
    </Button>
  );
}

// "How did it go?" once, after the first session that ran to its end. One answer is sent and nothing else is asked.
function FirstMessage() {
  const g = useGlance();
  const t = useTranslations('tool.daylight.timer');
  const tp = useTranslations('tool.daylight.panels.feedback');
  const [thanks, setThanks] = useState(false);
  const answer = (rating: TRating) => () => {
    void sendFeedback({ rating, topics: [], text: '', device: g.device, sessions: g.journey.sessions });
    setThanks(true);
    setTimeout(() => g.closeBanner('first'), THANKS_MS);
  };
  if (thanks)
    return (
      <div role="status" className="tm-message">
        <p className="font-bold">{t('thanks')}</p>
      </div>
    );
  return (
    <div role="group" aria-label={g.t('first.h')} className="tm-message tm-ask">
      <p className="font-bold">{g.t('first.h')}</p>
      <CloseMessage kind="first" />
      <div>
        {RATINGS.map((rating) => (
          <Button
            key={rating}
            variant="secondary"
            onClick={answer(rating)}
            className="min-w-0 px-1 leading-[1.15] whitespace-normal"
          >
            {tp(`rate.${rating}`)}
          </Button>
        ))}
      </div>
    </div>
  );
}

interface IMessageDef {
  icon: LucideIcon;
  tone: string;
}

const DEFS: Record<Exclude<TBannerKind, 'first'>, IMessageDef> = {
  conflict: { icon: PanelsTopLeft, tone: 'text-info' },
  update: { icon: RefreshCw, tone: 'text-info' },
  offline: { icon: WifiOff, tone: 'text-info' },
  fallback: { icon: Video, tone: 'text-awake' },
};

// One message at a time, part of the page: the clock gives it room, so it covers nothing.
export function Message({ kind }: { kind: TBannerKind }) {
  const g = useGlance();
  const t = useTranslations('tool.daylight.timer');
  if (kind === 'first') return <FirstMessage />;
  const { icon: Icon, tone } = DEFS[kind];
  const words: Record<Exclude<TBannerKind, 'first'>, [string, string]> = {
    conflict: [g.t('banner.conflict.t'), g.t('banner.conflict.d')],
    update: [g.t('banner.update.t'), g.t('banner.update.d')],
    offline: [g.t('banner.offline.t'), t('offline')],
    fallback: [t('video.t'), t('video.d')],
  };
  const action = (label: string, go: () => void): ReactNode => (
    <Button variant="secondary" onClick={go} className="tm-message-act">
      {label}
    </Button>
  );
  const [title, text] = words[kind];
  return (
    <div role="status" className="tm-message">
      <Icon className={cn('size-6 flex-none', tone)} strokeWidth={1.75} aria-hidden="true" />
      <p>
        <strong className="font-bold">{title}</strong> {text}
      </p>
      {kind === 'conflict' ? action(g.t('banner.conflict.btn'), g.a.takeOver) : null}
      {kind === 'update' ? action(g.t('banner.update.btn'), g.a.reload) : null}
      {kind === 'fallback' ? action(t('gotIt'), () => g.closeBanner(kind)) : null}
      {kind === 'update' || kind === 'offline' ? <CloseMessage kind={kind} /> : null}
    </div>
  );
}
