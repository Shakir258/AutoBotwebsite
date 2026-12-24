import React from 'react';
import { LucideIcon } from 'lucide-react';
import { Card } from '../ui/Card';

interface StatCardProps {
  title: string;
  value: number | string;
  icon: LucideIcon;
  subtitle?: string;
  badge?: string;
  variant?: 'default' | 'success' | 'warning' | 'info' | 'danger';
}

export function StatCard({
  title,
  value,
  icon: Icon,
  subtitle,
  badge,
  variant = 'default',
}: StatCardProps) {
  const variantStyles = {
    default: {
      bg: 'bg-white/5 border border-white/10',
      icon: 'text-[#94a3b8]',
    },
    success: {
      bg: 'bg-emerald-500/15 border border-emerald-500/30',
      icon: 'text-[#10b981]',
    },
    warning: {
      bg: 'bg-amber-500/15 border border-amber-500/30',
      icon: 'text-[#f59e0b]',
    },
    info: {
      bg: 'bg-blue-500/15 border border-blue-500/30',
      icon: 'text-[#3b82f6]',
    },
    danger: {
      bg: 'bg-rose-500/15 border border-rose-500/30',
      icon: 'text-[#ef4444]',
    },
  };

  const style = variantStyles[variant];

  return (
    <Card className="p-3.5 sm:p-5 flex flex-col justify-between hover:border-white/20 transition-all min-w-0">
      <div className="flex items-start justify-between gap-2 sm:gap-3 min-w-0">
        <div className="min-w-0">
          <p className="text-[10px] sm:text-xs font-semibold text-[#94a3b8] uppercase tracking-wider break-words">
            {title}
          </p>
          <h3 className="text-xl sm:text-2xl font-bold text-[#f8fafc] mt-1 break-words">
            {value}
          </h3>
        </div>
        <div className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl ${style.bg} flex items-center justify-center shrink-0`}>
          <Icon className={`w-4 h-4 sm:w-5 sm:h-5 ${style.icon}`} />
        </div>
      </div>

      {(subtitle || badge) && (
        <div className="flex items-center justify-between text-xs text-[#94a3b8] mt-3 pt-3 border-t border-white/10">
          {subtitle && <span>{subtitle}</span>}
          {badge && (
            <span className="font-medium text-[#60a5fa] bg-[#3b82f6]/15 border border-[#3b82f6]/30 px-2 py-0.5 rounded-md">
              {badge}
            </span>
          )}
        </div>
      )}
    </Card>
  );
}
