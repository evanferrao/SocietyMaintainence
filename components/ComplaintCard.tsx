import React from 'react';
import Link from 'next/link';
import { Status, Priority } from '@/lib/types';
import { StatusBadge } from './StatusBadge';
import { PriorityBadge } from './PriorityBadge';
import { Calendar, Image as ImageIcon, MessageSquare, ChevronRight, User as UserIcon } from 'lucide-react';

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
      className="group block bg-white rounded-xl border border-slate-200 p-5 shadow-2xs hover:border-blue-300 hover:shadow-xs transition relative"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700">
            {complaint.category}
          </span>
          <StatusBadge status={complaint.status} isOverdue={complaint.isOverdue} />
          <PriorityBadge priority={complaint.priority} />
        </div>

        <div className="flex items-center gap-1 text-xs text-slate-500 shrink-0">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <span>{formattedDate}</span>
        </div>
      </div>

      <div className="mb-4">
        <p className="text-slate-800 text-sm font-medium line-clamp-2 leading-relaxed">
          {complaint.description}
        </p>
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <div className="flex items-center gap-4">
          {complaint.resident && (
            <span className="flex items-center gap-1 font-medium text-slate-700">
              <UserIcon className="w-3.5 h-3.5 text-slate-400" />
              {complaint.resident.name}
            </span>
          )}

          {complaint.photoUrl && (
            <span className="flex items-center gap-1 text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
              <ImageIcon className="w-3 h-3" />
              Photo Attached
            </span>
          )}

          {complaint._count && (
            <span className="flex items-center gap-1 text-slate-500">
              <MessageSquare className="w-3 h-3" />
              {complaint._count.history} updates
            </span>
          )}
        </div>

        <div className="flex items-center gap-0.5 text-blue-600 font-semibold group-hover:translate-x-1 transition-transform">
          <span>View Details</span>
          <ChevronRight className="w-4 h-4" />
        </div>
      </div>
    </Link>
  );
}
