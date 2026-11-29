import * as React from 'react';
import { cn } from '@/src/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', hasError, ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex h-10 w-full rounded-lg border bg-white px-3 py-2 text-sm text-[#112218] placeholder:text-[#7D9486] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50',
        hasError
          ? 'border-[#DC2626] focus-visible:ring-[#DC2626]'
          : 'border-[#CBDAD0] hover:border-[#9EBCA8] focus-visible:border-[#15803D] focus-visible:ring-[#15803D]',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';
