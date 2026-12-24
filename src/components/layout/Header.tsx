'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Menu, RefreshCw, Bot, Wifi, WifiOff, LogOut, User } from 'lucide-react';
import { Button } from '../ui/Button';
import { api } from '@/lib/api';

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
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<{ username: string; role: string; fullName?: string } | null>(null);

  useEffect(() => {
    api.getMe().then((u) => setCurrentUser(u)).catch(() => {});
  }, []);

  const handleLogout = async () => {
    await api.logout();
    router.push('/login');
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-2 h-16 px-3 sm:px-4 md:px-8 border-b border-white/10 bg-[#0f172a]/80 backdrop-blur-md w-full max-w-full overflow-hidden">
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
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-[#3b82f6] to-[#8b5cf6] flex items-center justify-center text-white">
            <Bot className="w-4 h-4" />
          </div>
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

      {/* Right side: Actions & Status */}
      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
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

        {/* Current user & Sign Out */}
        {currentUser && (
          <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-xs text-[#f8fafc]">
            <User className="w-3.5 h-3.5 text-[#3b82f6]" />
            <span className="max-w-[120px] truncate">{currentUser.fullName || currentUser.username}</span>
            <span className="badge badge-blue text-[10px]">
              {currentUser.role === 'ROLE_ADMIN' ? 'ADMIN' : 'USER'}
            </span>
          </div>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          className="text-xs text-[#94a3b8] hover:text-rose-400 hover:bg-rose-500/10 gap-1"
          title="Sign Out"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sign Out</span>
        </Button>
      </div>
    </header>
  );
}
