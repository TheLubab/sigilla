import * as React from 'react';
import { Input as InputPrimitive } from '@base-ui/react/input';
import { cn } from '@/lib/utils';

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        'h-8 w-full min-w-0 rounded-none border border-base-300 bg-transparent px-2.5 py-1 text-xs transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-xs file:font-medium file:text-base-900 placeholder:text-base-500 focus-visible:border-primary-500 focus-visible:ring-1 focus-visible:ring-primary-500/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-base-100/50 disabled:opacity-50 aria-invalid:border-danger-500 aria-invalid:ring-1 aria-invalid:ring-danger-500/20 md:text-xs',
        className
      )}
      {...props}
    />
  );
}

export { Input };
