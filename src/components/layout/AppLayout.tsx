'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { MobileNav } from './MobileNav';
import { api } from '@/lib/api';
import { AlertCircle, RefreshCw, Terminal } from 'lucide-react';

interface AppLayoutProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function AppLayout({
  children,
  title,
  subtitle,
  onRefresh,
  isRefreshing = false,
}: AppLayoutProps) {
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isBackendOnline, setIsBackendOnline] = useState(false);
  const [isCheckingHealth, setIsCheckingHealth] = useState(true);

  const checkHealth = useCallback(async () => {
    setIsCheckingHealth(true);
    try {
      const res = await api.checkBackendHealth();
      setIsBackendOnline(res.online);
    } catch {
      setIsBackendOnline(false);
    } finally {
      setIsCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
    // Periodically poll backend health every 30s
    const interval = setInterval(checkHealth, 30000);
    return () => clearInterval(interval);
  }, [checkHealth]);

  const handleGlobalRefresh = () => {
    checkHealth();
    if (onRefresh) onRefresh();
  };

  return (
    <div className="h-dvh overflow-hidden flex bg-[#0f172a] font-sans text-[#f8fafc] antialiased w-full max-w-full">
        {/* Desktop Sidebar */}
        <Sidebar
          isBackendOnline={isBackendOnline}
          onRefreshHealth={checkHealth}
          isCheckingHealth={isCheckingHealth}
        />

        {/* Mobile Navigation Drawer */}
        <MobileNav
          isOpen={isMobileNavOpen}
          onClose={() => setIsMobileNavOpen(false)}
          isBackendOnline={isBackendOnline}
        />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
          <Header
            title={title}
            subtitle={subtitle}
            onOpenMobileMenu={() => setIsMobileNavOpen(true)}
            isBackendOnline={isBackendOnline}
            isCheckingHealth={isCheckingHealth}
            onRefresh={handleGlobalRefresh}
            isRefreshing={isRefreshing || isCheckingHealth}
          />

          {/* Backend Offline Notice Banner */}
          {!isBackendOnline && !isCheckingHealth && (
            <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-3 sm:px-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 max-w-7xl mx-auto">
                <div className="flex items-center gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <p className="text-xs text-amber-800 dark:text-amber-300">
                    <span className="font-semibold">PostgreSQL Database disconnected:</span> Verify your PostgreSQL service is running on port 5432.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <code className="hidden md:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-500/15 text-[11px] font-mono text-amber-900 dark:text-amber-200">
                    <Terminal className="w-3 h-3" />
                    pg_isready -p 5432
                  </code>
                  <button
                    onClick={checkHealth}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-600 text-white hover:bg-amber-700 transition-colors"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Retry Connection
                  </button>
                </div>
              </div>
            </div>
          )}

          <main className="flex-1 overflow-y-auto overflow-x-hidden min-w-0 w-full">
            <div className="p-3 sm:p-4 md:p-6 lg:p-8 max-w-7xl w-full min-w-0 mx-auto">
              {children}
            </div>
          </main>
        </div>
      </div>
  );
}
