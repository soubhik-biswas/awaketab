'use client';

import { RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';

// A page that replaces the one somebody asked for says so first: its headline takes the focus.
export function FocusHeading({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement | null>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <h1 ref={ref} tabIndex={-1} className="m-0 type-title outline-none">
      {children}
    </h1>
  );
}

// A plain link to this same address, so it also works when the scripts of an offline page did not load.
export function ReloadLink({ label, busy }: { label: string; busy: string }) {
  const [going, setGoing] = useState(false);
  return (
    <Button asChild variant="ghost" className="-ms-3">
      <a href="" aria-busy={going || undefined} onClick={() => setGoing(true)}>
        <RotateCcw className={going ? 'animate-spinner' : undefined} aria-hidden="true" />
        {going ? busy : label}
      </a>
    </Button>
  );
}
