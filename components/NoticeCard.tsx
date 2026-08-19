import React from 'react';
import { AlertTriangle, Calendar, User as UserIcon } from 'lucide-react';

interface NoticeCardProps {
  notice: {
    id: string;
    title: string;
    content: string;
    isImportant: boolean;
    createdAt: string | Date;
    author?: {
      name: string;
      email: string;
    };
  };
}

export function NoticeCard({ notice }: NoticeCardProps) {
  const formattedDate = new Date(notice.createdAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div
      className={`rounded-xl border p-5 transition bg-white shadow-xs ${
        notice.isImportant
          ? 'border-rose-300 ring-2 ring-rose-100 bg-linear-to-b from-rose-50/40 to-white'
          : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <div className="flex items-start justify-between gap-4 mb-3">
        <div>
          {notice.isImportant && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700 border border-rose-200 mb-2">
              <AlertTriangle className="w-3.5 h-3.5" />
              IMPORTANT NOTICE
            </span>
          )}
          <h3 className="text-lg font-bold text-slate-900 leading-snug">
            {notice.title}
          </h3>
        </div>

        <div className="flex items-center gap-1 text-xs text-slate-500 shrink-0 font-medium bg-slate-50 px-2.5 py-1 rounded-md border border-slate-100">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <span>{formattedDate}</span>
        </div>
      </div>

      <div className="text-slate-700 text-sm leading-relaxed whitespace-pre-wrap">
        {notice.content}
      </div>

      {notice.author && (
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-xs text-slate-500">
          <UserIcon className="w-3.5 h-3.5 text-slate-400" />
          <span>Posted by <strong className="text-slate-700">{notice.author.name}</strong></span>
        </div>
      )}
    </div>
  );
}
