'use client';

import { Check, Info } from 'lucide-react';
import { useIsClient } from 'usehooks-ts';

// One line about the browser that is open now; nothing is requested, only looked up.
export function ThisBrowser() {
  const client = useIsClient();
  const works = !client || 'wakeLock' in navigator;
  const Icon = works ? Check : Info;
  return (
    <p role="status" className="m-0 flex items-start gap-3 type-body">
      <Icon className="mt-0.5 size-6 flex-none" strokeWidth={1.75} aria-hidden="true" />
      <span>
        <b className="block font-semibold">
          {!client
            ? 'Checking this browser…'
            : works
              ? 'This browser can keep the screen awake.'
              : 'This browser has no wake lock.'}
        </b>
        {!client
          ? 'It takes a moment.'
          : works
            ? 'You can start now.'
            : 'The timer offers a silent video instead, after one tap.'}
      </span>
    </p>
  );
}
