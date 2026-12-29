'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  headerActions?: React.ReactNode;
  contentClassName?: string;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
}

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  headerActions,
  contentClassName,
  maxWidth = 'lg',
}: ModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const maxWidthStyles = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity animate-in fade-in"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div
        className={cn(
          'relative w-full max-w-[calc(100vw-24px)] bg-[#1e293b] text-[#f8fafc] rounded-2xl shadow-2xl border border-white/10 z-10 flex flex-col max-h-[88vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200',
          maxWidthStyles[maxWidth]
        )}
      >
        {/* Header */}
        <div
          className={cn(
            'flex border-b border-white/10 min-w-0',
            headerActions ? 'flex-col gap-2 px-4 py-3' : 'items-start justify-between gap-3 p-4 sm:p-5'
          )}
        >
          {(title || description) && (
            <div className="min-w-0">
              {title && (
                <h3 className="text-base sm:text-lg font-semibold text-[#f8fafc] break-words">{title}</h3>
              )}
              {description && (
                <div className="text-xs text-[#94a3b8] mt-0.5 break-words">{description}</div>
              )}
            </div>
          )}
          {headerActions ? (
            <div className="flex items-center gap-2 flex-wrap">{headerActions}</div>
          ) : (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#94a3b8] hover:text-white hover:bg-white/5 transition-colors shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Content */}
        <div className={cn('p-4 sm:p-5 overflow-y-auto min-w-0', contentClassName)}>{children}</div>

        {/* Footer */}
        {footer && (
          <div className="p-4 sm:p-5 pt-3 border-t border-white/10 flex flex-wrap items-center justify-end gap-2 bg-[#0f172a]/50">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
