'use client';

import { RotateCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

// A failure in the story under the timer. The timer sits in the layout above this boundary and keeps running, so a
// session that is awake stays awake; the page says what happened and offers a reload.
export default function HomeError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations('site');
  const tg = useTranslations('tool.glance');
  useEffect(() => {
    document.title = `${t('sys.error.h1').replace(/\.$/u, '')} · AwakeTab`;
  }, [error, t]);
  return (
    <section aria-labelledby="story-error" className="site-story">
      <div className="site-wrap grid justify-items-start gap-4 py-16 min-[900px]:py-24">
        <h2 id="story-error" className="m-0 type-title text-balance">
          {t('sys.error.h1')}
        </h2>
        <p className="m-0 max-w-[60ch] type-lead">{t('sys.error.lead')}</p>
        <div className="mt-2 flex w-full flex-wrap gap-3">
          <Button size="md" onClick={() => window.location.reload()}>
            <RotateCw className="size-5" strokeWidth={1.75} aria-hidden="true" />
            {tg('crash.btn')}
          </Button>
          <Button variant="secondary" size="md" onClick={reset}>
            {t('sys.retry')}
          </Button>
        </div>
      </div>
    </section>
  );
}
