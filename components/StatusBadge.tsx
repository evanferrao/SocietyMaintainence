import React from 'react';
import { Status } from '@/lib/types';
import { AlertCircle, Clock, CheckCircle2, Flame } from 'lucide-react';

interface StatusBadgeProps {
  status: Status | string;
  isOverdue?: boolean;
}

export function StatusBadge({ status, isOverdue }: StatusBadgeProps) {
  let badgeStyle = 'bg-blue-50 text-blue-700 border-blue-200';
  let label = 'Open';
  let Icon = AlertCircle;

  if (status === Status.IN_PROGRESS || status === 'IN_PROGRESS') {
    badgeStyle = 'bg-amber-50 text-amber-700 border-amber-200';
    label = 'In Progress';
    Icon = Clock;
  } else if (status === Status.RESOLVED || status === 'RESOLVED') {
    badgeStyle = 'bg-emerald-50 text-emerald-700 border-emerald-200';
    label = 'Resolved';
    Icon = CheckCircle2;
  }

  return (
    <div className="inline-flex items-center gap-1.5 flex-wrap">
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${badgeStyle}`}
      >
        <Icon className="w-3.5 h-3.5" />
        {label}
      </span>
      {isOverdue && status !== Status.RESOLVED && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-700 border border-rose-300 animate-pulse">
          <Flame className="w-3.5 h-3.5 text-rose-600" />
          Overdue
        </span>
      )}
    </div>
  );
}
