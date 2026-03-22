import { cn } from '@/lib/utils';

/** Filtre satırı — kart görünümü, tek tip */
export function Toolbar({ className, ...props }: React.ComponentPropsWithoutRef<'div'>) {
  return (
    <div
      className={cn(
        'mb-8 flex flex-wrap items-end gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm',
        className
      )}
      {...props}
    />
  );
}
