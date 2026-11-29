import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/src/lib/utils';

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, hasError, children, ...props }, ref) => (
    <div className="relative w-full">
      <select
        ref={ref}
        className={cn(
          'flex h-10 w-full appearance-none rounded-lg border bg-white pl-3 pr-9 py-2 text-sm text-[#112218] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer',
          hasError
            ? 'border-[#DC2626] focus-visible:ring-[#DC2626]'
            : 'border-[#CBDAD0] hover:border-[#9EBCA8] focus-visible:border-[#15803D] focus-visible:ring-[#15803D]',
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4C6355]"
        aria-hidden="true"
      />
    </div>
  )
);
Select.displayName = 'Select';
