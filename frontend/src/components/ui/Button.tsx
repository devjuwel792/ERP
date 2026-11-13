import * as React from 'react';
import { cn } from '../../utils/cn';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'outline';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', ...props }, ref) => {
    const base = 'inline-flex items-center justify-center font-medium rounded px-4 py-2 text-sm transition-colors focus:outline-none disabled:opacity-50';
    const variants = {
      primary: 'bg-[var(--color-primary,#4eb529)] text-white hover:bg-[var(--color-primary-hover,#3d9221)]',
      secondary: 'bg-slate-100 text-slate-800 hover:bg-slate-200',
      danger: 'bg-red-600 text-white hover:bg-red-700',
      outline: 'border border-[#e9ebec] bg-transparent hover:bg-[#f3f3f9] text-[#495057]'
    };

    return (
      <button
        ref={ref}
        className={cn(base, variants[variant], className)}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

