import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type PageShellProps = {
  children: ReactNode;
  className?: string;
  /** Tam genişlik içerik (harita vb.) */
  flush?: boolean;
};

/** Konsol sayfaları: tek tip yatay boşluk ve maksimum genişlik */
export function PageShell({ children, className, flush }: PageShellProps) {
  return (
    <div
      className={cn(
        'mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8',
        flush && 'max-w-none',
        className
      )}
    >
      {children}
    </div>
  );
}
