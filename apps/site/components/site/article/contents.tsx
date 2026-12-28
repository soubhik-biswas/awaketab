'use client';

import { useEffect, useState } from 'react';

export interface IContentsItem {
  id: string;
  label: string;
}

// "On this page": plain links that work without scripts. The section being read is marked.
export function Contents({ title, items }: { title: string; items: readonly IContentsItem[] }) {
  const [here, setHere] = useState<string | null>(null);
  useEffect(() => {
    const seen = new Set<string>();
    const watch = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) seen.add(entry.target.id);
          else seen.delete(entry.target.id);
        }
        const first = items.find((item) => seen.has(item.id));
        if (first) setHere(first.id);
      },
      { rootMargin: '-10% 0px -60% 0px' },
    );
    for (const item of items) {
      const section = document.getElementById(item.id);
      if (section) watch.observe(section);
    }
    return () => watch.disconnect();
  }, [items]);
  return (
    <nav aria-labelledby="contents-h" className="at-contents">
      <h2 id="contents-h" className="m-0 mb-1 type-body font-semibold">
        {title}
      </h2>
      <ul role="list" className="m-0 -ms-3 list-none p-0">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              aria-current={here === item.id ? 'true' : undefined}
              className="flex min-h-11 items-center px-3 py-1.5 type-body text-ink no-underline underline-offset-4 hover:underline"
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
