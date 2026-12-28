'use client';

import * as React from 'react';
import { cn } from 'cn';

const CHOSEN = [
  ':scope > [data-state="on"]',
  ':scope > [data-state="checked"]',
  ':scope > [data-state="active"]',
].join();
const TIME_QUICK = 220;
const EASE_OUT = 'cubic-bezier(0.2, 0.8, 0.25, 1)';

// The mark under the chosen tab or segment. It takes the chosen item's box at once and slides there from where it
// was seen last, so a second choice in the middle of a slide does not jump. It works on its parent's direct children.
function Marker({ className, ...props }: React.ComponentProps<'span'>) {
  const ref = React.useRef<HTMLSpanElement>(null);

  React.useLayoutEffect(() => {
    const el = ref.current;
    const list = el?.parentElement;
    if (!el || !list) return;
    let shown = false;
    let slide: Animation | undefined;

    const place = (moving: boolean) => {
      const item = list.querySelector<HTMLElement>(CHOSEN);
      if (!item || !item.offsetWidth) {
        shown = false;
        el.style.opacity = '0';
        list.removeAttribute('data-marker');
        return;
      }
      const from = moving && shown ? el.getBoundingClientRect() : null;
      el.style.opacity = '1';
      el.style.left = `${item.offsetLeft}px`;
      el.style.top = `${item.offsetTop}px`;
      el.style.width = `${item.offsetWidth}px`;
      el.style.height = `${item.offsetHeight}px`;
      list.setAttribute('data-marker', 'on');
      shown = true;
      if (!from || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      slide?.cancel();
      const to = el.getBoundingClientRect();
      if (!to.width || !to.height) return;
      slide = el.animate(
        [
          {
            transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`,
          },
          { transform: 'none' },
        ],
        { duration: TIME_QUICK, easing: EASE_OUT },
      );
    };

    place(false);
    const resize = new ResizeObserver(() => place(false));
    resize.observe(list);
    const choice = new MutationObserver(() => place(true));
    choice.observe(list, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-state'] });
    return () => {
      resize.disconnect();
      choice.disconnect();
      slide?.cancel();
      list.removeAttribute('data-marker');
    };
  }, []);

  return (
    <span
      ref={ref}
      aria-hidden="true"
      data-slot="marker"
      className={cn('pointer-events-none absolute origin-top-left', className)}
      {...props}
    />
  );
}

// The chosen item is set heavier. A hidden copy at that weight keeps its width, so the neighbours stay put.
function heavyCopy(children: React.ReactNode): { 'data-text'?: string } {
  return typeof children === 'string' ? { 'data-text': children } : {};
}

const HEAVY_COPY =
  'data-text:flex-col data-text:gap-0 data-text:after:invisible data-text:after:block data-text:after:h-0 data-text:after:overflow-hidden data-text:after:content-[attr(data-text)]';

export { Marker, heavyCopy, HEAVY_COPY };
