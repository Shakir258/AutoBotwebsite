'use client';

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';

export interface PaginationProps {
  page: number; // 0-indexed
  size: number;
  totalElements: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
  onSizeChange?: (nextSize: number) => void;
  sizeOptions?: number[];
  itemLabel?: string;
  isLoading?: boolean;
  scrollToTop?: boolean;
}

export function Pagination({
  page,
  size,
  totalElements,
  totalPages,
  onPageChange,
  onSizeChange,
  sizeOptions = [10, 20, 50, 100],
  itemLabel = 'items',
  isLoading = false,
  scrollToTop = true,
}: PaginationProps) {
  const safeTotalPages = Math.max(1, totalPages || Math.ceil(totalElements / Math.max(1, size)));
  const safePage = Math.min(Math.max(0, page), safeTotalPages - 1);

  const startItem = totalElements === 0 ? 0 : safePage * size + 1;
  const endItem = totalElements === 0 ? 0 : Math.min(totalElements, (safePage + 1) * size);

  const startPage = Math.max(0, safePage - 2);
  const endPage = Math.min(safeTotalPages - 1, safePage + 2);
  const pageNumbers: number[] = [];
  for (let p = startPage; p <= endPage; p++) {
    pageNumbers.push(p);
  }

  // Tight mobile window: always shows at most [prev] [curr] [next] or nearby pages so it never scrolls
  const mobileStart = Math.max(0, safePage - 1);
  const mobileEnd = Math.min(safeTotalPages - 1, safePage + 1);
  const mobilePages: number[] = [];
  for (let p = mobileStart; p <= mobileEnd; p++) {
    mobilePages.push(p);
  }

  const scrollMainToTop = () => {
    if (!scrollToTop || typeof window === 'undefined') return;
    const mainEl = document.querySelector('main');
    if (mainEl) {
      mainEl.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectPage = (next: number) => {
    if (isLoading || next < 0 || next >= safeTotalPages || next === safePage) return;
    onPageChange(next);
    scrollMainToTop();
  };

  return (
    <div className="w-full max-w-full pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      {/* Summary + Page Size */}
      <div className="flex items-center justify-between sm:justify-start gap-2.5 text-xs text-[#94a3b8] w-full sm:w-auto">
        <span className="truncate">
          Showing <strong className="text-[#f8fafc]">{startItem}</strong>
          {totalElements > 0 && (
            <>
              –<strong className="text-[#f8fafc]">{endItem}</strong>
            </>
          )}{' '}
          of <strong className="text-[#f8fafc]">{totalElements}</strong> {itemLabel}
        </span>

        {onSizeChange && (
          <label className="inline-flex items-center gap-1.5 shrink-0">
            <span className="hidden xs:inline sm:inline text-[11px] uppercase tracking-wide">Per page:</span>
            <select
              value={size}
              disabled={isLoading}
              onChange={(e) => {
                const nextSize = Number(e.target.value);
                onSizeChange(nextSize);
                scrollMainToTop();
              }}
              className="px-2 py-1 rounded-lg bg-[#0f172a] border border-white/10 text-xs text-[#f8fafc] focus:outline-none focus:border-[#3b82f6] min-h-[34px] cursor-pointer"
            >
              {sizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {/* Single-Row Crisp Page Navigation Controls */}
      {safeTotalPages > 1 && (
        <nav
          className="flex items-center justify-center gap-1 sm:gap-1.5 w-full sm:w-auto"
          aria-label={`${itemLabel} pagination`}
        >
          <Button
            variant="secondary"
            size="sm"
            disabled={safePage === 0 || isLoading}
            onClick={() => handleSelectPage(safePage - 1)}
            aria-label="Previous page"
            className="gap-1 h-8 min-w-8 px-1.5 sm:h-9 sm:min-w-9 sm:px-3 shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Prev</span>
          </Button>

          {/* Mobile compact numbers (fits 320px+ with zero scrollbar) */}
          <div className="flex sm:hidden items-center gap-1">
            {mobileStart > 0 && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isLoading}
                  onClick={() => handleSelectPage(0)}
                  className="h-8 min-w-8 px-1.5 shrink-0 text-xs"
                >
                  1
                </Button>
                {mobileStart > 1 && (
                  <span className="text-[#94a3b8] text-xs leading-none shrink-0">&hellip;</span>
                )}
              </>
            )}

            {mobilePages.map((p) => (
              <Button
                key={p}
                variant={p === safePage ? 'primary' : 'secondary'}
                size="sm"
                disabled={isLoading}
                onClick={() => handleSelectPage(p)}
                className="h-8 min-w-8 px-1.5 shrink-0 text-xs"
                aria-current={p === safePage ? 'page' : undefined}
              >
                {p + 1}
              </Button>
            ))}

            {mobileEnd < safeTotalPages - 1 && (
              <>
                {mobileEnd < safeTotalPages - 2 && (
                  <span className="text-[#94a3b8] text-xs leading-none shrink-0">&hellip;</span>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isLoading}
                  onClick={() => handleSelectPage(safeTotalPages - 1)}
                  className="h-8 min-w-8 px-1.5 shrink-0 text-xs"
                >
                  {safeTotalPages}
                </Button>
              </>
            )}
          </div>

          {/* Desktop full windowed numbers */}
          <div className="hidden sm:flex items-center gap-1.5">
            {startPage > 0 && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isLoading}
                  onClick={() => handleSelectPage(0)}
                  className="h-9 min-w-9 px-2 shrink-0 text-xs"
                >
                  1
                </Button>
                {startPage > 1 && (
                  <span className="px-0.5 text-[#94a3b8] text-xs shrink-0">&hellip;</span>
                )}
              </>
            )}

            {pageNumbers.map((p) => (
              <Button
                key={p}
                variant={p === safePage ? 'primary' : 'secondary'}
                size="sm"
                disabled={isLoading}
                onClick={() => handleSelectPage(p)}
                className="h-9 min-w-9 px-2 shrink-0 text-xs"
                aria-current={p === safePage ? 'page' : undefined}
              >
                {p + 1}
              </Button>
            ))}

            {endPage < safeTotalPages - 1 && (
              <>
                {endPage < safeTotalPages - 2 && (
                  <span className="px-0.5 text-[#94a3b8] text-xs shrink-0">&hellip;</span>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isLoading}
                  onClick={() => handleSelectPage(safeTotalPages - 1)}
                  className="h-9 min-w-9 px-2 shrink-0 text-xs"
                >
                  {safeTotalPages}
                </Button>
              </>
            )}
          </div>

          <Button
            variant="secondary"
            size="sm"
            disabled={safePage >= safeTotalPages - 1 || isLoading}
            onClick={() => handleSelectPage(safePage + 1)}
            aria-label="Next page"
            className="gap-1 h-8 min-w-8 px-1.5 sm:h-9 sm:min-w-9 sm:px-3 shrink-0"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </nav>
      )}
    </div>
  );
}
