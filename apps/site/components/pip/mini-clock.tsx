'use client';

import { useState } from 'react';
import { useLocale } from 'next-intl';
import type { TFaceId, TFaceTheme } from '@/components/face';
import { MiniView, type IMiniActions } from '@/components/pip/mini-view';
import { cn } from '@/lib/utils';
import { localeDial } from '@/lib/clock-format';
import { MINI_SIZE, type TMiniSize } from '@/lib/surfaces/pip';
import type { ISurfaceView } from '@/lib/surfaces/session';
import { isToolLang } from '@/lib/tool/strings';

interface IMiniClockProps {
  view: ISurfaceView;
  theme: TFaceTheme;
  face?: TFaceId;
  onClose?: () => void;
  className?: string;
}

const NO_ACTIONS: IMiniActions = {};

// A still mini clock at its true size, for the dev board. The real one lives in its own window (pip-launcher.tsx).
export function MiniClock({ view, theme, face = 'ring', onClose, className }: IMiniClockProps) {
  const locale = useLocale();
  const lang = isToolLang(locale) ? locale : 'en';
  const [now] = useState(() => Date.now());
  const [size, setSize] = useState<TMiniSize>('expanded');
  return (
    <div
      data-slot="mini-clock"
      className={cn(theme, 'overflow-hidden rounded-control shadow-e2', className)}
      style={MINI_SIZE[size]}
    >
      <MiniView
        view={view}
        theme={theme}
        face={face}
        lang={lang}
        fmt={localeDial(lang)}
        now={now}
        size={size}
        onSize={setSize}
        actions={onClose ? { back: onClose } : NO_ACTIONS}
      />
    </div>
  );
}
