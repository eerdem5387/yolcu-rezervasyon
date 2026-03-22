import { cn } from '@/lib/utils';

export function LoadingState({ className, ...props }: React.ComponentPropsWithoutRef<'p'>) {
  return (
    <p className={cn('text-sm text-gray-500', className)} {...props}>
      Yükleniyor…
    </p>
  );
}

export function EmptyState({ className, ...props }: React.ComponentPropsWithoutRef<'p'>) {
  return <p className={cn('text-sm text-gray-500', className)} {...props} />;
}
