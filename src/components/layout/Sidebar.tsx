'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Briefcase,
  FileCheck2,
  Building2,
  Users,
  MessageSquare,
  FileCode,
  Sliders,
  Cpu,
  Settings,
  Bot,
  RefreshCw,
  LogOut,
} from 'lucide-react';
import { api } from '@/lib/api';

interface SidebarProps {
  isBackendOnline?: boolean;
  onRefreshHealth?: () => void;
  isCheckingHealth?: boolean;
}

export function Sidebar({
  isBackendOnline = false,
  onRefreshHealth,
  isCheckingHealth = false,
}: SidebarProps) {
  const pathname = usePathname();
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

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Search Profiles', href: '/search-profiles', icon: Sliders },
    { name: 'Discovered Jobs', href: '/jobs', icon: Briefcase },
    { name: 'Applications', href: '/applications', icon: FileCheck2 },
    { name: 'Companies', href: '/companies', icon: Building2 },
    { name: 'Recruiters & Contacts', href: '/contacts', icon: Users },
    { name: 'Outreach & Messages', href: '/messages', icon: MessageSquare },
    { name: 'Message Templates', href: '/templates', icon: FileCode },
    { name: 'Automation Runs', href: '/automation', icon: Cpu },
    { name: 'Candidate & Settings', href: '/settings', icon: Settings },
  ];

  return (
    <aside className="hidden lg:flex flex-col w-[260px] border-r border-white/10 bg-[#1e293b] text-[#f8fafc] shrink-0 h-screen sticky top-0 z-20">
      {/* Brand Header */}
      <div className="flex items-center gap-3 px-6 h-16 border-b border-white/10">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#3b82f6] to-[#8b5cf6] flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
          <Bot className="w-5 h-5" />
        </div>
        <div>
          <span className="text-base font-bold bg-gradient-to-r from-[#60a5fa] to-[#c084fc] bg-clip-text text-transparent">
            AutoBot
          </span>
          <span className="block text-[10px] text-[#94a3b8] font-medium tracking-wide uppercase">
            Automation Studio
          </span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
        {navigation.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? 'bg-[#3b82f6]/15 text-white border-l-[3px] border-[#3b82f6] shadow-xs'
                  : 'text-[#94a3b8] hover:text-white hover:bg-white/5'
              }`}
            >
              <item.icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-[#3b82f6]' : 'text-[#94a3b8]'
                }`}
              />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* User Profile + Logout + Backend Status Footer */}
      <div className="p-4 border-t border-white/10 space-y-3">
        {currentUser && (
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#0f172a]/70 border border-white/10">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#3b82f6] to-[#8b5cf6] flex items-center justify-center text-xs font-bold text-white shrink-0">
                {(currentUser.fullName || currentUser.username || 'U').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#f8fafc] truncate">
                  {currentUser.fullName || currentUser.username}
                </div>
                <div className="text-[10px] text-[#94a3b8] uppercase tracking-wide truncate">
                  {currentUser.role === 'ROLE_ADMIN' ? 'Admin' : 'User'}
                </div>
              </div>
            </div>
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-1.5 rounded-lg text-[#94a3b8] hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="p-3 rounded-xl bg-[#0f172a]/70 border border-white/10 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#94a3b8]">
              PostgreSQL Database
            </span>
            <button
              onClick={onRefreshHealth}
              disabled={isCheckingHealth}
              title="Ping backend"
              className="text-[#94a3b8] hover:text-white transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isCheckingHealth ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                isBackendOnline ? 'bg-emerald-500 shadow-xs shadow-emerald-500/50' : 'bg-rose-500'
              }`}
            />
            <span className="text-xs font-semibold text-[#f8fafc]">
              {isBackendOnline ? 'Connected (:5432)' : 'Offline / Standby'}
            </span>
          </div>

          {!isBackendOnline && (
            <p className="text-[11px] text-[#94a3b8] leading-tight">
              Ensure PostgreSQL is running on port 5432.
            </p>
          )}
        </div>
      </div>
    </aside>
  );
}
