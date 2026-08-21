import React from 'react';
import { Priority } from '@/lib/types';

interface PriorityBadgeProps {
  priority: Priority | string;
}

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  let badgeStyle = 'text-[#576353] dark:text-[#9fae9d]';
  let label = 'Low';

  if (priority === Priority.MEDIUM || priority === 'MEDIUM') {
    badgeStyle = 'text-[#9c6117] dark:text-[#e5a85e] font-medium';
    label = 'Medium';
  } else if (priority === Priority.HIGH || priority === 'HIGH') {
    badgeStyle = 'text-[#975d44] dark:text-[#c4795c] font-semibold';
    label = 'High';
  }

  return (
    <span className={`inline-flex items-center text-[13px] ${badgeStyle}`}>
      {label}
    </span>
  );
}

