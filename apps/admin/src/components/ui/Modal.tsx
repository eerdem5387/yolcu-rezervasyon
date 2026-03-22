'use client';

import { useEffect, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Button } from './Button';

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Daha geniş form alanı */
  wide?: boolean;
};

export function Modal({ open, onClose, title, description, children, className, wide }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        className={cn(
          'max-h-[90vh] w-full overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-xl',
          wide ? 'max-w-3xl' : 'max-w-lg',
          className
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-[1] flex items-start justify-between gap-4 border-b border-gray-100 bg-white px-6 py-4">
          <div className="min-w-0">
            <h2 id="modal-title" className="text-base font-semibold text-gray-900">
              {title}
            </h2>
            {description ? <div className="mt-1 text-sm text-gray-500">{description}</div> : null}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="shrink-0 px-2 text-gray-500"
            onClick={onClose}
            aria-label="Kapat"
          >
            ×
          </Button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
