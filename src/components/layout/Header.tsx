'use client';

import React from 'react';
import Link from 'next/link';
import { Menu, RefreshCw, Bot, Wifi, WifiOff } from 'lucide-react';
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
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 md:px-8 border-b border-white/10 bg-[#0f172a]/80 backdrop-blur-md">
      {/* Left side: Hamburger + Page Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-xl text-[#94a3b8] hover:bg-white/5 hover:text-white transition-colors"
          aria-label="Open mobile navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Mobile brand (shown on small screens) */}
        <div className="flex lg:hidden items-center gap-2 mr-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-[#3b82f6] to-[#8b5cf6] flex items-center justify-center text-white">
            <Bot className="w-4 h-4" />
          </div>
        </div>

        <div>
          {title && (
            <h1 className="text-base sm:text-lg font-bold text-[#f8fafc] leading-tight">
              {title}
            </h1>
          )}
          {subtitle && (
            <p className="hidden sm:block text-xs text-[#94a3b8]">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Right side: Actions & Status */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Connection status pill */}
        <div
          className={`hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${
            isCheckingHealth
              ? 'bg-white/5 text-[#94a3b8] border-white/10'
              : isBackendOnline
              ? 'badge-green'
              : 'badge-red'
          }`}
        >
          {isCheckingHealth ? (
            <>
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#94a3b8]" />
              <span>Checking Database...</span>
            </>
          ) : isBackendOnline ? (
            <>
              <Wifi className="w-3.5 h-3.5 text-emerald-400" />
              <span>Database Connected</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-rose-400" />
              <span>Database Disconnected</span>
            </>
          )}
        </div>

        {/* Refresh Action */}
        {onRefresh && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            isLoading={isRefreshing}
            className="hidden sm:inline-flex bg-white/5 border-white/10 text-white hover:bg-white/10"
            title="Refresh current data from database"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </Button>
        )}

        {/* Quick link to login/settings */}
        <Link href="/login">
          <Button variant="ghost" size="sm" className="text-xs text-[#94a3b8] hover:text-white hover:bg-white/5">
            Sign In
          </Button>
        </Link>
      </div>
    </header>
  );
}
