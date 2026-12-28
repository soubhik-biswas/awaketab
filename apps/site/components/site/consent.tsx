'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { consentChanged } from '@/lib/telemetry/client';
import { cn } from '@/lib/utils';

const SETTINGS = 'at.v1.settings';
const ONBOARDING = 'at.v1.onboarding';
const TIP = 'analytics';
const SHOWN_MS = 5000;

function readJson(key: string): Record<string, unknown> | null {
  try {
    const raw = localStorage.getItem(key);
    const value: unknown = raw ? JSON.parse(raw) : null;
    return value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function readTips(): unknown[] {
  const tips = readJson(ONBOARDING)?.dismissedTips;
  return Array.isArray(tips) ? (tips as unknown[]) : [];
}

// The answer is the telemetry switch (docs/08 §2.1) plus one dismissed tip (§2.6); private mode keeps it per page.
function save(allow: boolean): void {
  try {
    localStorage.setItem(SETTINGS, JSON.stringify({ ...(readJson(SETTINGS) ?? { v: 1 }), telemetry: allow }));
    const tips = readTips();
    if (!tips.includes(TIP)) tips.push(TIP);
    localStorage.setItem(ONBOARDING, JSON.stringify({ ...readJson(ONBOARDING), v: 1, dismissedTips: tips }));
  } catch {
    return;
  } finally {
    document.documentElement.dataset.consent = '';
    consentChanged();
  }
}

// Only the two fields the answer wrote go back, so a setting changed in between is kept.
function takeBack(before: unknown): void {
  try {
    const settings = { ...(readJson(SETTINGS) ?? { v: 1 }), telemetry: before };
    localStorage.setItem(SETTINGS, JSON.stringify(settings));
    const tips = readTips().filter((tip) => tip !== TIP);
    localStorage.setItem(ONBOARDING, JSON.stringify({ ...readJson(ONBOARDING), v: 1, dismissedTips: tips }));
  } catch {
    return;
  } finally {
    delete document.documentElement.dataset.consent;
    consentChanged();
  }
}

const answered = (): boolean => readTips().includes(TIP) || readJson(SETTINGS)?.telemetry === false;

// The question about counting, as a plain row of the page: in the timer's foot on large views, below it on others.
export function ConsentRow({ placement }: { placement: 'foot' | 'below' }) {
  const t = useTranslations('site');
  const [answer, setAnswer] = useState<{ allow: boolean; before: unknown } | null>(null);
  const [gone, setGone] = useState(false);
  const row = useRef<HTMLDivElement>(null);
  const undo = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  const undone = useRef(false);
  const foot = placement === 'foot';

  // A page React renders on the client (the 404) loses the boot script's mark on <html>, so the row checks too.
  useEffect(() => {
    if (answered()) setGone(true);
  }, []);

  useEffect(() => {
    if (!answer) {
      if (undone.current) first.current?.focus({ preventScroll: true });
      undone.current = false;
      return;
    }
    undo.current?.focus({ preventScroll: true });
    let timer = 0;
    // The row waits while someone is on it, so Undo never vanishes under a pointer or the keyboard.
    const leave = () => {
      const el = row.current;
      if (el && (el.matches(':hover') || el.querySelector(':focus-visible'))) {
        timer = window.setTimeout(leave, 1000);
        return;
      }
      if (el?.contains(document.activeElement)) document.getElementById('content')?.focus({ preventScroll: true });
      setGone(true);
    };
    timer = window.setTimeout(leave, SHOWN_MS);
    return () => window.clearTimeout(timer);
  }, [answer]);

  if (gone) return null;

  const pick = (allow: boolean) => () => {
    const before = readJson(SETTINGS)?.telemetry;
    save(allow);
    setAnswer({ allow, before });
  };
  const back = () => {
    if (!answer) return;
    takeBack(answer.before);
    undone.current = true;
    setAnswer(null);
  };

  return (
    <div
      ref={row}
      role="group"
      aria-label={t('consent.title')}
      data-slot="consent"
      data-answered={answer ? '' : undefined}
      className={cn(
        'site-count type-small text-ink',
        !foot && 'border-t border-line bg-sheet in-[.site-under]:border-0 in-[.site-under]:bg-transparent',
      )}
    >
      <div className={cn('flex flex-wrap items-center', foot ? 'gap-x-2' : 'site-wrap gap-x-6 gap-y-1 py-3')}>
        <p aria-live="polite" className={cn('m-0', !foot && 'flex-[1_1_240px]')}>
          <b className="font-semibold">
            {answer ? t(answer.allow ? 'daylight.count.thanks' : 'daylight.count.kept') : t('consent.title')}
          </b>{' '}
          <span className="text-ink-2">
            {answer ? t('daylight.count.where') : t(foot ? 'daylight.count.short' : 'consent.body')}
          </span>
        </p>
        <div className={cn('flex flex-wrap', !foot && '-mx-3')}>
          {answer ? (
            <Button key="undo" ref={undo} variant="ghost" onClick={back}>
              {t('daylight.count.undo')}
            </Button>
          ) : (
            <>
              <Button key="no" ref={first} variant="ghost" onClick={pick(false)}>
                {t('consent.decline')}
              </Button>
              <Button key="yes" variant="ghost" onClick={pick(true)}>
                {t('consent.allow')}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
