'use client';

import { CircleCheck, Info } from 'lucide-react';
import { useIsClient } from 'usehooks-ts';

// Says what this browser can really do, so it is worked out after mount. Until then both lines hold the space unseen
// and neither is claimed. The icon stays ink: green means a screen that is awake now, and this is only an ability.
export function FooterStatus({
  href,
  hrefLang,
  native,
  fallback,
}: {
  href: string;
  hrefLang?: string | undefined;
  native: string;
  fallback: string;
}) {
  const mounted = useIsClient();
  if (!mounted)
    return (
      <span aria-hidden="true" className="invisible grid min-h-11 items-center ps-7 font-semibold">
        <span className="col-start-1 row-start-1">{native}</span>
        <span className="col-start-1 row-start-1">{fallback}</span>
      </span>
    );
  const held = 'wakeLock' in navigator;
  const Icon = held ? CircleCheck : Info;
  return (
    <a
      data-state={held ? 'native' : 'fallback'}
      href={href}
      hrefLang={hrefLang}
      className="inline-flex min-h-11 items-center gap-2 font-semibold text-ink no-underline underline-offset-4 hover:underline"
    >
      <Icon
        className={held ? 'size-5 flex-none text-ink' : 'size-5 flex-none text-info'}
        strokeWidth={1.75}
        aria-hidden="true"
      />
      {held ? native : fallback}
    </a>
  );
}
