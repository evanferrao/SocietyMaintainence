import React from 'react';
import { Priority } from '@/lib/types';
import { ArrowDown, ArrowRight, ArrowUp } from 'lucide-react';

interface PriorityBadgeProps {
  priority: Priority | string;
}

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  let badgeStyle = 'bg-slate-100 text-slate-700 border-slate-200';
  let label = 'Low';
  let Icon = ArrowDown;

  if (priority === Priority.MEDIUM || priority === 'MEDIUM') {
    badgeStyle = 'bg-amber-50 text-amber-800 border-amber-200';
    label = 'Medium';
    Icon = ArrowRight;
  } else if (priority === Priority.HIGH || priority === 'HIGH') {
    badgeStyle = 'bg-rose-50 text-rose-700 border-rose-200 font-semibold';
    label = 'High';
    Icon = ArrowUp;
  }

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${badgeStyle}`}
    >
      <Icon className="w-3 h-3" />
      {label}
    </span>
  );
}
