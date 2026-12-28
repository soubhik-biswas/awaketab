'use client';

import { Component, type ReactNode } from 'react';
import { RotateCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { wake } from '@/lib/wake';

// What the frame shows when the tool itself fails: what happened, what it means for the screen, and one way on.
function Crash() {
  const t = useTranslations('tool.glance');
  return (
    <div
      role="alert"
      className="absolute inset-0 z-(--z-dialog) flex flex-col items-center [justify-content:safe_center] gap-3 overflow-y-auto bg-sheet px-6 py-8 text-center text-ink"
    >
      <h2 className="m-0 max-w-[560px] type-title">{t('crash.h')}</h2>
      <p className="m-0 max-w-[460px] type-body text-ink-2">{t('crash.d')}</p>
      <Button size="md" onClick={() => window.location.reload()} className="mt-3">
        <RotateCw strokeWidth={1.75} aria-hidden="true" />
        {t('crash.btn')}
      </Button>
    </div>
  );
}

// A failure while drawing the tool must not leave the lock held with nothing on screen to show or stop it: the
// session is stopped, the screen may sleep again, and the frame says so.
export class ToolBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(): void {
    wake.stop();
  }

  override render(): ReactNode {
    return this.state.failed ? <Crash /> : this.props.children;
  }
}
