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
      className={`rounded-lg border p-5 sm:p-[18px] transition ${
        notice.isImportant
          ? 'border-[#eecfc2] dark:border-[#5c3323] bg-[#fbf0ec]/40 dark:bg-[#302019]/40'
          : 'bg-[#ffffff] dark:bg-[#1a201a] border-[#cad5c7] dark:border-[#262f24]'
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          {notice.isImportant && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] text-[11px] font-semibold uppercase tracking-wider bg-[#fbf0ec] dark:bg-[#302019] text-[#975d44] dark:text-[#c4795c] mb-1.5">
              Important
            </span>
          )}
          <h3 className="text-base font-semibold text-[#252923] dark:text-[#e8ede9] leading-snug">
            {notice.title}
          </h3>
        </div>

        <div className="text-[13px] text-[#7d8b7a] dark:text-[#6d7b6b] shrink-0 font-medium">
          {formattedDate}
        </div>
      </div>

      <div className="text-[#576353] dark:text-[#9fae9d] text-[15px] leading-relaxed whitespace-pre-wrap">
        {notice.content}
      </div>

      {notice.author && (
        <div className="mt-3.5 pt-2.5 border-t border-[#cad5c7]/60 dark:border-[#262f24] flex items-center gap-1.5 text-[13px] text-[#7d8b7a] dark:text-[#6d7b6b]">
          <UserIcon className="w-3.5 h-3.5 text-[#8ba079]" />
          <span>
            Posted by <strong className="font-medium text-[#252923] dark:text-[#e8ede9]">{notice.author.name}</strong>
          </span>
        </div>
      )}
    </div>
  );
}
