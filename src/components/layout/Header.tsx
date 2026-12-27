'use client';

import React from 'react';
import { Menu, RefreshCw } from 'lucide-react';
import { Button } from '../ui/Button';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  onOpenMobileMenu: () => void;
  isBackendOnline?: boolean;
  isCheckingHealth?: boolean;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function Header({
  title,
  subtitle,
  onOpenMobileMenu,
  isBackendOnline = false,
  isCheckingHealth = false,
  onRefresh,
  isRefreshing = false,
}: HeaderProps) {
  const statusTitle = isCheckingHealth
    ? 'Checking database connection...'
    : isBackendOnline
    ? 'Database Connected'
    : 'Database Disconnected';

  return (
    <header className="shrink-0 z-30 flex items-center justify-between gap-2 h-16 px-3 sm:px-4 md:px-8 border-b border-white/10 bg-[#0f172a]/85 backdrop-blur-md w-full max-w-full overflow-hidden">
      {/* Left side: Hamburger + Page Title */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-xl text-[#94a3b8] hover:bg-white/5 hover:text-white transition-colors shrink-0"
          aria-label="Open mobile navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Mobile brand (shown on small screens) */}
        <div className="flex lg:hidden items-center shrink-0">
          <img
            src="/autobot-logo.png"
            alt="AutoBot Logo"
            className="w-7 h-7 rounded-lg object-cover border border-white/10"
          />
        </div>

        <div className="min-w-0 flex-1">
          {title && (
            <h1 className="text-sm sm:text-lg font-bold text-[#f8fafc] leading-tight truncate">
              {title}
            </h1>
          )}
          {subtitle && (
            <p className="hidden sm:block text-xs text-[#94a3b8] truncate">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Right side: DB status dot + Refresh icon only */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <span
          title={statusTitle}
          aria-label={statusTitle}
          className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/5 border border-white/10"
        >
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              isCheckingHealth
                ? 'bg-slate-400 animate-pulse'
                : isBackendOnline
                ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)]'
                : 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.75)]'
            }`}
          />
        </span>

        {onRefresh && (
          <Button
            variant="outline"
            size="icon"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="w-9 h-9 bg-white/5 border-white/10 text-white hover:bg-white/10"
            title="Refresh"
            aria-label="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </Button>
        )}
      </div>
    </header>
  );
}
