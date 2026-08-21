import React from 'react';
import Link from 'next/link';
import { Status, Priority } from '@/lib/types';
import { StatusBadge } from './StatusBadge';
import { PriorityBadge } from './PriorityBadge';
import { ChevronRight } from 'lucide-react';

export interface ComplaintSummary {
  id: string;
  category: string;
  description: string;
  photoUrl?: string | null;
  status: Status | string;
  priority: Priority | string;
  createdAt: string | Date;
  isOverdue?: boolean;
  resident?: {
    name: string;
    email: string;
  };
  _count?: {
    history: number;
  };
}

interface ComplaintCardProps {
  complaint: ComplaintSummary;
  hrefPrefix?: string; // '/complaints' or '/admin/complaints'
}

export function ComplaintCard({ complaint, hrefPrefix = '/complaints' }: ComplaintCardProps) {
  const formattedDate = new Date(complaint.createdAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <Link
      href={`${hrefPrefix}/${complaint.id}`}
      className={`group block bg-[#ffffff] dark:bg-[#1a201a] rounded-lg border border-[#cad5c7] dark:border-[#262f24] p-[18px] hover:border-[#8ba079] dark:hover:border-[#8ba079] transition relative ${
        complaint.isOverdue ? 'border-l-2 border-l-[#975d44]' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2 text-[13px] text-[#7d8b7a] dark:text-[#6d7b6b]">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium text-[#576353] dark:text-[#9fae9d]">
            {complaint.category}
          </span>
          <span className="text-[#cad5c7] dark:text-[#262f24]">·</span>
          <PriorityBadge priority={complaint.priority} />
        </div>
        <span className="text-[13px] shrink-0">{formattedDate}</span>
      </div>

      <div className="mb-3.5">
        <p className="text-[#252923] dark:text-[#e8ede9] text-[15px] font-semibold line-clamp-2 leading-snug">
          {complaint.description}
        </p>
      </div>

      <div className="pt-3 border-t border-[#cad5c7]/60 dark:border-[#262f24] flex items-center justify-between text-[13px] text-[#576353] dark:text-[#9fae9d]">
        <div className="flex items-center gap-2.5 flex-wrap">
          <StatusBadge status={complaint.status} isOverdue={complaint.isOverdue} />
          {complaint.resident && (
            <span className="text-[13px] text-[#7d8b7a] dark:text-[#6d7b6b]">
              {complaint.resident.name}
            </span>
          )}
          {complaint.photoUrl && (
            <span className="text-[11px] text-[#8ba079] font-medium">
              Photo
            </span>
          )}
          {complaint._count && (
            <span className="text-[13px] text-[#7d8b7a] dark:text-[#6d7b6b]">
              {complaint._count.history} updates
            </span>
          )}
        </div>

        <span className="text-sm font-medium text-[#8ba079] group-hover:underline inline-flex items-center gap-0.5 shrink-0">
          View <ChevronRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </Link>
  );
}

