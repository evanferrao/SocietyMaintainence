import React from 'react';
import { Status } from '@/lib/types';

interface StatusBadgeProps {
  status: Status | string;
  isOverdue?: boolean;
}

export function StatusBadge({ status, isOverdue }: StatusBadgeProps) {
  let badgeStyle = 'bg-[#e4ebe1] dark:bg-[#222c21] text-[#252923] dark:text-[#bcc8b7] border-[#cad5c7] dark:border-[#262f24]';
  let dotColor = 'bg-[#8ba079]';
  let label = 'Open';

  if (status === Status.IN_PROGRESS || status === 'IN_PROGRESS') {
    badgeStyle = 'bg-[#fef8ee] dark:bg-[#2c2417] text-[#9c6117] dark:text-[#e5a85e] border-[#ebd1ad] dark:border-[#423420]';
    dotColor = 'bg-[#d97706] dark:bg-[#e5a85e]';
    label = 'In progress';
  } else if (status === Status.RESOLVED || status === 'RESOLVED') {
    badgeStyle = 'bg-[#d8e2d4] dark:bg-[#1f281e] text-[#252923] dark:text-[#e8ede9] border-[#bcc8b7] dark:border-[#262f24]';
    dotColor = 'bg-[#8ba079]';
    label = 'Resolved';
  }

  return (
    <div className="inline-flex items-center gap-1.5 flex-wrap">
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[13px] font-medium border ${badgeStyle}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
        <span>{label}</span>
      </span>
      {isOverdue && status !== Status.RESOLVED && (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-[#975d44] dark:bg-[#975d44] text-white">
          Overdue
        </span>
      )}
    </div>
  );
}
