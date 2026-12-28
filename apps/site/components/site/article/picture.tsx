'use client';

import { ImageOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { cn } from '@/lib/utils';

// A picture in its own reserved space. If it does not load, its description stands there instead.
export function Picture({
  src,
  width = 1200,
  height = 750,
  alt,
  className,
}: {
  src: string;
  width?: number | undefined;
  height?: number | undefined;
  alt: string;
  className?: string;
}) {
  const t = useTranslations('content.daylight');
  const [failed, setFailed] = useState(false);
  const box = cn('w-full max-w-full rounded-panel', className);
  if (failed)
    return (
      <div
        className={cn(
          box,
          'flex flex-col items-center justify-center gap-2 border-[1.5px] border-dashed border-edge p-5 text-center type-small text-ink-2',
        )}
        style={{ aspectRatio: `${String(width)} / ${String(height)}` }}
      >
        <ImageOff className="size-6" strokeWidth={1.75} aria-hidden="true" />
        <strong className="font-semibold text-ink">{t('imageFailed')}</strong>
        <span>{alt}</span>
      </div>
    );
  return (
    <img
      src={src}
      width={width}
      height={height}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={cn(box, 'h-auto bg-well')}
    />
  );
}
