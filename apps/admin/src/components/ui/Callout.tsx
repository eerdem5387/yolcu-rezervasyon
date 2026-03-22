import { cn } from '@/lib/utils';

const variants = {
  info: 'border-blue-200 bg-blue-50 text-blue-900',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
  success: 'border-green-200 bg-green-50 text-green-900',
  error: 'border-red-200 bg-red-50 text-red-900',
} as const;

export function Callout({
  variant = 'info',
  className,
  ...props
}: React.ComponentPropsWithoutRef<'div'> & { variant?: keyof typeof variants }) {
  return (
    <div
      role="note"
      className={cn('rounded-lg border px-3 py-2 text-sm', variants[variant], className)}
      {...props}
    />
  );
}
