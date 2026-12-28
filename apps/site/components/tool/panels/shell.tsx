'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';
import { ChevronLeft, X, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useGlance } from '../context';
import { PanelFrame } from './frame';

export { PanelFrame } from './frame';

export function CloseButton({ label, className }: { label: string; className?: string }) {
  const g = useGlance();
  return (
    <TooltipProvider delayDuration={500}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={label} onClick={() => g.a.close()} className={className}>
            <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </Button>
        </TooltipTrigger>
        <TooltipContent className="z-(--z-tooltip)">{label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export function PanelBody({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex flex-col gap-3', className)}>{children}</div>;
}

const FootSlot = createContext<HTMLElement | null>(null);

interface IFootAction {
  label: string;
  go: () => void;
  icon?: LucideIcon;
  disabled?: boolean;
  danger?: boolean;
  loading?: boolean;
  // The one main button of a view. Only Help has it, because a blocked timer has none of its own.
  main?: boolean;
}

function FootButton({ label, go, icon: Icon, disabled, danger, loading, main }: IFootAction) {
  return (
    <Button
      variant={main ? 'default' : danger ? 'destructive' : 'secondary'}
      size="md"
      loading={loading ?? false}
      disabled={disabled}
      onClick={go}
      className="h-auto min-h-14 min-w-0 px-3 py-2 leading-[1.15] whitespace-normal"
    >
      {Icon ? <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" /> : null}
      {label}
    </Button>
  );
}

const FOOT = 'grid flex-none gap-2 border-t border-line px-(--pad) pt-3 pb-5';

// What a body pins under itself. It is drawn in the panel's foot, so it never scrolls away.
export function PanelFoot({
  primary,
  secondary,
  children,
}: {
  primary?: IFootAction;
  secondary?: IFootAction;
  children?: ReactNode;
}) {
  const slot = useContext(FootSlot);
  if (!slot) return null;
  return createPortal(
    <div className={FOOT}>
      {(primary ?? secondary) ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(148px,1fr))] gap-2">
          {secondary ? <FootButton {...secondary} /> : null}
          {primary ? <FootButton {...primary} /> : null}
        </div>
      ) : null}
      {children}
    </div>,
    slot,
  );
}

interface IPanelShellProps {
  open: boolean;
  title: string;
  sub?: string;
  children: ReactNode;
  back?: () => void;
  footer?: ReactNode;
  tabs?: ReactNode;
  // What is shown. The body starts at its top again when this changes.
  view?: string;
}

// The frame every panel shares: title, Close, Back when it was opened from Settings, tabs that stay, a body that
// scrolls inside the side padding, and a foot.
export function PanelShell({ open, title, sub, children, back, footer, tabs, view }: IPanelShellProps) {
  const g = useGlance();
  const t = useTranslations('tool.daylight.mood');
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const read = useRef(title);
  // Another panel in the same frame: focus goes to its title, as it does when one opens.
  useEffect(() => {
    if (read.current === title) return;
    read.current = title;
    if (open) heading.current?.focus({ preventScroll: true });
  }, [title, open]);
  const header = (
    <div className="flex items-start gap-2 ps-(--pad) pe-3 pt-3.5 pb-1.5">
      {back ? (
        <Button variant="ghost" onClick={back} className="-ms-3 flex-none px-3">
          <ChevronLeft className="size-5" strokeWidth={1.75} aria-hidden="true" />
          {t('back')}
        </Button>
      ) : null}
      <div className="flex min-h-11 min-w-0 flex-1 flex-col justify-center">
        <h2 ref={heading} data-panel-title="" tabIndex={-1} className="m-0 type-lead leading-tight outline-none">
          {title}
        </h2>
        {sub ? <p className="m-0 type-small text-ink-2">{sub}</p> : null}
      </div>
      <CloseButton label={g.t('panel.close')} className="flex-none" />
    </div>
  );
  return (
    <PanelFrame open={open} label={title} onClose={() => g.a.close()} header={header}>
      {tabs ? <div className="flex-none px-(--pad)">{tabs}</div> : null}
      <div
        key={view}
        data-panel-body=""
        className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-(--pad) pt-2 pb-6 transition-opacity duration-quick ease-out starting:opacity-0"
      >
        <FootSlot value={slot}>{children}</FootSlot>
      </div>
      {footer ? <div className={FOOT}>{footer}</div> : null}
      <div ref={setSlot} className="flex-none empty:hidden" />
    </PanelFrame>
  );
}
