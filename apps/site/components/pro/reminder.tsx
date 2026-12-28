'use client';

import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { useGlance } from '@/components/tool/context';
import { Button } from '@/components/ui/button';
import { PRO_ENABLED } from '@/lib/features';
import { reminderShown, setReminderOff, usedEnough, useReminder } from '@/lib/pro/reminder';

const UNDO_MS = 5000;

// The one reminder about Pro, a line on the finished screen. It shows for a single finished session, ever: a new
// session, a closed tab, either button or a look at About Pro ends it for good.
export function ProReminder() {
  const g = useGlance();
  const t = useTranslations('proflow.daylight.reminder');
  const { shownFor, off } = useReminder();
  const { endedAt } = g;
  const due =
    PRO_ENABLED &&
    g.st === 'ended' &&
    endedAt !== null &&
    g.panel === 'none' &&
    g.W >= 360 &&
    g.H >= 560 &&
    !off &&
    (shownFor === null || shownFor === endedAt) &&
    !g.pro.isPro &&
    !g.pro.account &&
    usedEnough(g.history);

  useEffect(() => {
    if (due) reminderShown(endedAt);
  }, [due, endedAt]);

  if (!due) return null;

  const dismiss = () => {
    setReminderOff(true);
    toast(t('gone'), { duration: UNDO_MS, action: { label: t('undo'), onClick: () => setReminderOff(false) } });
  };

  return (
    <section
      aria-label={t('label')}
      className="flex w-full flex-col gap-2 border-t-[1.5px] border-line pt-3 min-[600px]:flex-row min-[600px]:items-center min-[600px]:justify-between min-[600px]:gap-6"
    >
      <p className="m-0 type-small">
        <b className="font-bold">{t('ask')}</b> {t('say', { max: g.pro.maxDevices })}
      </p>
      <div className="flex flex-wrap gap-2 max-[599px]:[&>*]:flex-1">
        <Button type="button" variant="secondary" onClick={() => g.a.open('pro')}>
          {t('see')}
        </Button>
        <Button type="button" variant="ghost" onClick={dismiss}>
          {t('never')}
        </Button>
      </div>
    </section>
  );
}
