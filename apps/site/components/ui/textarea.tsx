import * as React from 'react';
import { cn } from 'cn';

import { fieldClasses } from '@/components/ui/field-classes';

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(fieldClasses, 'block h-28 min-h-28 resize-y py-3.5', className)}
      {...props}
    />
  );
}

export { Textarea };
