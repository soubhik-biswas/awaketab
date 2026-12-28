'use client';

import * as React from 'react';

import { Spinner } from '@/components/ui/spinner';

// Remembers the button's resting width and holds it while it works, so a shorter label does not shrink it.
function ButtonBusy({ loading }: { loading: boolean }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const width = React.useRef(0);

  React.useLayoutEffect(() => {
    const button = ref.current?.parentElement;
    if (!button) return;
    if (loading) {
      if (width.current) button.style.minWidth = `${width.current}px`;
      return () => {
        button.style.minWidth = '';
      };
    }
    width.current = button.offsetWidth;
    const observer = new ResizeObserver(() => {
      width.current = button.offsetWidth;
    });
    observer.observe(button);
    return () => observer.disconnect();
  }, [loading]);

  return (
    <span ref={ref} aria-hidden="true" className={loading ? 'inline-flex' : 'hidden'}>
      {loading ? <Spinner /> : null}
    </span>
  );
}

export { ButtonBusy };
