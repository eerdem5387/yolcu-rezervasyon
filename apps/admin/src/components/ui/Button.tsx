import { forwardRef } from 'react';
import { cn } from '@/lib/utils';

const variants = {
  primary: 'bg-brand-600 text-white shadow-sm hover:bg-brand-700 focus-visible:ring-brand-500',
  secondary:
    'border border-gray-200 bg-white text-gray-800 shadow-sm hover:bg-gray-50 focus-visible:ring-gray-300',
  danger:
    'border border-red-200 bg-white text-red-700 shadow-sm hover:bg-red-50 focus-visible:ring-red-300',
  ghost: 'text-brand-600 hover:bg-brand-50 focus-visible:ring-brand-200',
  /** Küçük ikon / zoom vb. */
  icon: 'border border-gray-200 bg-white text-gray-700 shadow-sm hover:bg-gray-50',
} as const;

const sizes = {
  sm: 'rounded-lg px-3 py-1.5 text-xs font-semibold',
  md: 'rounded-xl px-5 py-2.5 text-sm font-semibold',
  lg: 'rounded-xl px-6 py-3 text-sm font-semibold',
  icon: 'inline-flex h-10 w-10 items-center justify-center rounded-xl p-0 text-lg font-semibold leading-none',
} as const;

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'primary', size = 'md', type = 'button', ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
});
