import * as React from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from 'lucide-react';

import { Alert, AlertAction, AlertClose, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

type TStatusAlertVariant = 'info' | 'success' | 'paused' | 'refused';

interface IStatusAlertAction {
  label: React.ReactNode;
  onClick: () => void;
}

export interface IStatusAlertProps extends Omit<React.ComponentProps<'div'>, 'title'> {
  variant: TStatusAlertVariant;
  title: React.ReactNode;
  icon?: LucideIcon;
  action?: IStatusAlertAction;
  onClose?: () => void;
  closeLabel?: string;
}

const ICON: Record<TStatusAlertVariant, LucideIcon> = {
  info: Info,
  success: CircleCheck,
  paused: TriangleAlert,
  refused: CircleAlert,
};

// A message for narrow places: the action always goes under the words.
export function StatusAlert({
  variant,
  title,
  icon,
  action,
  onClose,
  closeLabel = 'Close',
  children,
  ...props
}: IStatusAlertProps) {
  const Icon = icon ?? ICON[variant];
  return (
    <Alert variant={variant} layout="stack" {...props}>
      <Icon aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      {children ? <AlertDescription>{children}</AlertDescription> : null}
      {action ? (
        <AlertAction>
          <Button variant="secondary" onClick={action.onClick}>
            {action.label}
          </Button>
        </AlertAction>
      ) : null}
      {onClose ? <AlertClose label={closeLabel} onClick={onClose} /> : null}
    </Alert>
  );
}
