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
  X,
  Bot,
  Wifi,
  WifiOff,
  LogOut,
} from 'lucide-react';
import { api } from '@/lib/api';

interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
  isBackendOnline?: boolean;
}

export function MobileNav({ isOpen, onClose, isBackendOnline = false }: MobileNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<{ username: string; role: string; fullName?: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      api.getMe().then((u) => setCurrentUser(u)).catch(() => {});
    }
  }, [isOpen]);

  const handleLogout = async () => {
    await api.logout();
    onClose();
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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed inset-y-0 left-0 w-[min(288px,85vw)] bg-[#1e293b] text-[#f8fafc] border-r border-white/10 shadow-2xl flex flex-col z-10 animate-in slide-in-from-left duration-200">
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-6 h-16 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#3b82f6] to-[#8b5cf6] flex items-center justify-center text-white">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <span className="text-base font-bold bg-gradient-to-r from-[#60a5fa] to-[#c084fc] bg-clip-text text-transparent">
                AutoBot
              </span>
              <span className="block text-[10px] text-[#94a3b8] font-medium tracking-wider uppercase">
                Automation Studio
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#94a3b8] hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Links */}
        <nav className="flex-1 px-4 py-4 space-y-1.5 overflow-y-auto">
          {navigation.map((item) => {
            const isActive =
              pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={onClose}
                className={`flex items-center gap-3 px-3.5 py-3 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#3b82f6]/15 text-white border-l-[3px] border-[#3b82f6]'
                    : 'text-[#94a3b8] hover:text-white hover:bg-white/5'
                }`}
              >
                <item.icon
                  className={`w-5 h-5 ${
                    isActive ? 'text-[#3b82f6]' : 'text-[#94a3b8]'
                  }`}
                />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-white/10 space-y-2.5 pb-[max(1rem,env(safe-area-inset-bottom))]">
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
                  <div className="text-[10px] text-[#94a3b8] uppercase truncate">
                    {currentUser.role === 'ROLE_ADMIN' ? 'Admin' : 'User'}
                  </div>
                </div>
              </div>
              <button
                onClick={handleLogout}
                title="Sign Out"
                className="p-2 rounded-lg text-[#94a3b8] hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#0f172a]/70 border border-white/10 text-xs">
            {isBackendOnline ? (
              <>
                <Wifi className="w-4 h-4 text-emerald-500" />
                <span className="text-emerald-400 font-medium">
                  Database Connected (:5432)
                </span>
              </>
            ) : (
              <>
                <WifiOff className="w-4 h-4 text-rose-500" />
                <span className="text-rose-400 font-medium">
                  Database Disconnected
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
