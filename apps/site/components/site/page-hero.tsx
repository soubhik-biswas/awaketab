import { Play } from 'lucide-react';
import type { ReactNode } from 'react';
import { WindowLight } from '@/components/daylight/window-light';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList } from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { START, WRAP } from './article/frame';
import './article.css';

// The way back: one link to the page above this one.
export function Crumb({ href, label, name }: { href: string; label: string; name: string }) {
  return (
    <Breadcrumb aria-label={name}>
      <BreadcrumbList className="m-0 mb-1.5 list-none p-0 type-small text-ink">
        <BreadcrumbItem>
          <BreadcrumbLink href={href} className="at-link inline-flex min-h-11 items-center">
            {label}
          </BreadcrumbLink>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}

// The top of a page: the wall with still window light, or a flat surface. `--site-head` is the height of a header
// that floats over it, so the light runs behind the header too.
export function Opening({
  light,
  flat,
  children,
  className,
}: {
  light?: { p: number; slat?: number; glow?: number };
  flat?: 'wall' | 'sheet';
  children: ReactNode;
  className?: string;
}) {
  const slat = light?.slat ?? 1;
  return (
    <div className="at-opening" data-flat={flat}>
      {light && (
        <WindowLight
          p={light.p}
          slat={slat}
          glow={light.glow ?? 0.85}
          // On a phone the words fill the width, and half-open slats would run through them.
          className={slat < 0.9 ? 'max-md:hidden' : undefined}
        />
      )}
      <div className={cn('relative z-1', WRAP, className)}>{children}</div>
    </div>
  );
}

export interface IHeroAction {
  href?: string;
  label: string;
}

export function HeroButtons({ primary, secondary }: { primary?: IHeroAction; secondary?: IHeroAction }) {
  if (!primary && !secondary) return null;
  return (
    <div className="flex w-full flex-wrap gap-3">
      {primary && (
        <Button asChild size="lg" className={START}>
          <a href={primary.href}>
            <Play className="size-4.5" fill="currentColor" aria-hidden="true" />
            <span>{primary.label}</span>
          </a>
        </Button>
      )}
      {secondary && (
        <Button asChild variant="secondary" size="lg" className={START}>
          <a href={secondary.href}>{secondary.label}</a>
        </Button>
      )}
    </div>
  );
}
