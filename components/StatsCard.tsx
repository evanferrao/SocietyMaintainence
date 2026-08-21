import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatsCardProps {
  title: string;
  value: number | string;
  icon: LucideIcon;
  color?: 'blue' | 'amber' | 'emerald' | 'rose' | 'purple' | 'slate' | 'sage' | 'terracotta';
  subtitle?: string;
}

export function StatsCard({
  title,
  value,
  icon: Icon,
  color = 'sage',
  subtitle,
}: StatsCardProps) {
  const colorStyles: Record<string, { bg: string; text: string; border: string }> = {
    sage: {
      bg: 'bg-[#e4ebe1] dark:bg-[#283325]',
      text: 'text-[#526d42] dark:text-[#9fb48d]',
      border: 'border-[#cad5c7] dark:border-[#384734]',
    },
    blue: {
      bg: 'bg-[#e4ebe1] dark:bg-[#283325]',
      text: 'text-[#526d42] dark:text-[#9fb48d]',
      border: 'border-[#cad5c7] dark:border-[#384734]',
    },
    amber: {
      bg: 'bg-[#fbf3e8] dark:bg-[#342718]',
      text: 'text-[#9c6117] dark:text-[#e5a85e]',
      border: 'border-[#ebd1ad] dark:border-[#523d24]',
    },
    emerald: {
      bg: 'bg-[#ebf4ee] dark:bg-[#1a2e20]',
      text: 'text-[#25683d] dark:text-[#62c084]',
      border: 'border-[#bfe0cc] dark:border-[#2b4d34]',
    },
    rose: {
      bg: 'bg-[#fbf0ec] dark:bg-[#3a2016]',
      text: 'text-[#975d44] dark:text-[#e68d6c]',
      border: 'border-[#eecfc2] dark:border-[#5c3323]',
    },
    terracotta: {
      bg: 'bg-[#fbf0ec] dark:bg-[#3a2016]',
      text: 'text-[#975d44] dark:text-[#e68d6c]',
      border: 'border-[#eecfc2] dark:border-[#5c3323]',
    },
    purple: {
      bg: 'bg-[#f5eef8] dark:bg-[#2f1f33]',
      text: 'text-[#7d3c8c] dark:text-[#c482d4]',
      border: 'border-[#e3d0ea] dark:border-[#4d2a57]',
    },
    slate: {
      bg: 'bg-[#f0f4f0] dark:bg-[#232b21]',
      text: 'text-[#576353] dark:text-[#9fae9d]',
      border: 'border-[#cad5c7] dark:border-[#2f382d]',
    },
  };

  const currentStyle = colorStyles[color] || colorStyles.sage;

  return (
    <div className="bg-[#ffffff] dark:bg-[#1d221c] p-5 rounded-xl border border-[#cad5c7] dark:border-[#2f382d] shadow-2xs hover:shadow-xs transition flex items-center justify-between gap-4">
      <div>
        <p className="text-xs font-semibold text-[#576353] dark:text-[#9fae9d] uppercase tracking-wider mb-1">
          {title}
        </p>
        <p className="text-2xl sm:text-3xl font-extrabold text-[#252923] dark:text-[#e8ede9] tracking-tight">
          {value}
        </p>
        {subtitle && (
          <p className="text-xs text-[#7d8b7a] dark:text-[#6d7b6b] mt-1 font-medium">{subtitle}</p>
        )}
      </div>

      <div
        className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${currentStyle.bg} ${currentStyle.text} border ${currentStyle.border}`}
      >
        <Icon className="w-6 h-6" />
      </div>
    </div>
  );
}
