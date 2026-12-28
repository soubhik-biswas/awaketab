'use client';

import { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { MiniView, type IMiniActions } from '@/components/pip/mini-view';
import { miniDial, miniLang, useCloseOnStop, useOwnLock } from '@/components/pip/pip-launcher';
import { blockReason } from '@/components/pip/words';
import { useLowBattery } from '@/components/tool/hooks';
import { toFaceId } from '@/components/face';
import { useToolSettings } from '@/lib/tool/settings';
import { useFaceTheme, useMounted, useWindowNow } from '@/lib/surfaces/hooks';
import { joinMirror, type IMirror } from '@/lib/surfaces/mirror';
import { focusTab, readMiniSize, resizeMini, saveMiniSize, type TMiniSize } from '@/lib/surfaces/pip';
import { EXTEND_SEC, surfaceView } from '@/lib/surfaces/session';
import { isLive } from '@/lib/wake';

const IDLE = {
  state: 'idle',
  totalSec: 3600,
  startedAt: null,
  endsAt: null,
  pausedAt: null,
  pausedMs: 0,
  pauseReason: null,
  endedAt: null,
  mode: null,
  advice: null,
} as const;

// The popup fallback at /pip: the mini clock mirrors the AwakeTab tab that opened it and holds its own wake lock.
// The mirror carries its buttons to that tab; only the focus sound stays there. It draws only in the browser, since
// its clock and session come from the opening tab.
export function PipPage() {
  const t = useTranslations('surfaces.pip');
  const locale = useLocale();
  const settings = useToolSettings();
  const theme = useFaceTheme();
  const mounted = useMounted();
  const now = useWindowNow(null);
  const [mirror, setMirror] = useState<IMirror | null>(null);
  const [, setHeard] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [size, setSize] = useState<TMiniSize>(() => (typeof window === 'undefined' ? 'expanded' : readMiniSize()));

  useEffect(() => {
    const m = joinMirror(() => setHeard((n) => n + 1));
    setMirror(m);
    return () => m.dispose();
  }, []);

  const heard = mirror?.snap(now) ?? null;
  const snap = heard ?? { ...IDLE, now };
  const live = isLive(snap.state);
  const held = useOwnLock(mounted ? window : null, live && snap.pausedAt === null, attempt);
  const lang = miniLang(locale);
  const fmt = miniDial(settings, lang);
  const view = surfaceView(snap, { held, locale, fmt });
  const close = useCallback(() => window.close(), []);
  useCloseOnStop(snap.state, close);
  const reason = blockReason(snap.advice, useLowBattery());

  const onSize = useCallback((next: TMiniSize, resize: boolean) => {
    setSize(next);
    saveMiniSize(next);
    if (resize) resizeMini(window, next);
  }, []);
  const back = () => focusTab(window.opener);
  const actions: IMiniActions = {
    pause: () => mirror?.send('pause'),
    resume: () => mirror?.send('resume'),
    extend: () => mirror?.send('add', EXTEND_SEC * 1000),
    undo: () => mirror?.send('undo'),
    stop: () => mirror?.send('stop'),
    start: heard ? () => mirror?.send('start') : undefined,
    startSec: settings.totalSec,
    retry: () => {
      setAttempt((n) => n + 1);
      mirror?.send('retry');
    },
    fix: back,
    back,
  };

  return (
    <>
      <h1 className="sr-only">{t('title')}</h1>
      {mounted ? (
        <MiniView
          view={view}
          theme={theme}
          face={toFaceId(settings.face)}
          lang={lang}
          fmt={fmt}
          now={now}
          size={size}
          reason={reason}
          onSize={onSize}
          onClose={close}
          actions={actions}
          className="h-dvh w-screen"
        />
      ) : null}
    </>
  );
}
