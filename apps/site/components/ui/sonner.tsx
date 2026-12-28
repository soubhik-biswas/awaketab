'use client';

import * as React from 'react';
import { useTheme } from 'next-themes';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

export const toastActionClasses =
  'inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-key border-0 bg-transparent px-3 type-body leading-tight font-bold text-on-ink underline underline-offset-4 [transition:background-color_var(--time-quick)_var(--ease-out)] hover:bg-on-ink/16 focus-visible:outline-on-ink focus-visible:-outline-offset-4';

// Sonner sets its own size and movement on the item outside any layer, so ours are marked important: the message
// rises 8 px in panel time and leaves in quick time.
const MESSAGE = [
  'inset-x-0 mx-auto flex min-h-13 w-fit! max-w-full items-center gap-2 rounded-control bg-ink py-1 ps-5 pe-1.5 font-sans type-body leading-[1.3] font-medium text-on-ink shadow-e2',
  'max-[600px]:mx-0 max-[600px]:w-[calc(100%-2*var(--mobile-offset-left))]!',
  'motion-safe:data-[swiping=false]:[transition:transform_var(--time-panel)_var(--ease-out),opacity_var(--time-panel)_var(--ease-out)]!',
  'data-[mounted=false]:[--y:translateY(8px)]!',
  'data-[removed=true]:[--y:translateY(8px)]! motion-safe:data-[removed=true]:duration-(--time-quick)!',
].join(' ');

const Toaster = ({ ...props }: ToasterProps) => {
  const { resolvedTheme } = useTheme();
  const theme: ToasterProps['theme'] = resolvedTheme === 'light' ? 'light' : resolvedTheme ? 'dark' : 'system';

  return (
    <Sonner
      theme={theme}
      className="toaster group"
      position="bottom-center"
      visibleToasts={1}
      duration={5000}
      offset={{ bottom: 'var(--toast-offset-bottom, 24px)' }}
      mobileOffset={{ right: '12px', bottom: 'var(--toast-offset-bottom-mobile, 88px)', left: '12px' }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: MESSAGE,
          content: 'min-w-0 flex-1 py-2 pe-3',
          title: 'font-semibold',
          icon: 'hidden',
          description: 'text-on-ink/85',
          actionButton: toastActionClasses,
          cancelButton: toastActionClasses,
        },
      }}
      style={{ '--width': 'min(560px, calc(100vw - 24px))', zIndex: 'var(--z-toast)' } as React.CSSProperties}
      {...props}
    />
  );
};

export { Toaster };
