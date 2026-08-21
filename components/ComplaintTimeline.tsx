import React from 'react';
import { Status } from '@/lib/types';
import { StatusBadge } from './StatusBadge';
import { ArrowRight, Clock, MessageSquareQuote } from 'lucide-react';

export interface HistoryItem {
  id: string;
  oldStatus: Status | string;
  newStatus: Status | string;
  note?: string | null;
  changedBy: string;
  createdAt: string | Date;
}

interface ComplaintTimelineProps {
  history: HistoryItem[];
}

export function ComplaintTimeline({ history }: ComplaintTimelineProps) {
  if (!history || history.length === 0) {
    return (
      <div className="py-6 text-center text-sm text-[#576353] dark:text-[#9fae9d] bg-[#f0f4f0] dark:bg-[#232b21] rounded-lg border border-dashed border-[#cad5c7] dark:border-[#2f382d]">
        No status history recorded yet.
      </div>
    );
  }

  return (
    <div className="relative pl-6 space-y-4 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-[#cad5c7] dark:before:bg-[#262f24]">
      {history.map((item, index) => {
        const isLatest = index === history.length - 1;
        const dateObj = new Date(item.createdAt);
        const formattedDate = dateObj.toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
        const formattedTime = dateObj.toLocaleTimeString(undefined, {
          hour: '2-digit',
          minute: '2-digit',
        });

        return (
          <div key={item.id} className="relative group">
            {/* Step Bullet */}
            <div
              className={`absolute -left-6 top-1 w-6 h-6 rounded-full border flex items-center justify-center bg-[#ffffff] dark:bg-[#1a201a] ${
                isLatest
                  ? 'border-[#8ba079] text-[#8ba079]'
                  : 'border-[#cad5c7] dark:border-[#262f24] text-[#7d8b7a] dark:text-[#6d7b6b]'
              }`}
            >
              <div
                className={`w-2 h-2 rounded-full ${
                  isLatest ? 'bg-[#8ba079]' : 'bg-[#cad5c7] dark:bg-[#262f24]'
                }`}
              />
            </div>

            {/* Content Container */}
            <div className="bg-[#ffffff] dark:bg-[#1a201a] p-4 sm:p-4.5 rounded-lg border border-[#cad5c7] dark:border-[#262f24] hover:border-[#8ba079] dark:hover:border-[#8ba079] transition text-sm">
              {/* Header: Status transition + Timestamp */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  {item.oldStatus === item.newStatus ? (
                    <StatusBadge status={item.newStatus} />
                  ) : (
                    <div className="flex items-center gap-1.5 text-sm">
                      <StatusBadge status={item.oldStatus} />
                      <ArrowRight className="w-3.5 h-3.5 text-[#7d8b7a] dark:text-[#6d7b6b]" />
                      <StatusBadge status={item.newStatus} />
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5 text-[13px] text-[#7d8b7a] dark:text-[#6d7b6b]">
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    {formattedDate} at {formattedTime}
                  </span>
                </div>
              </div>

              {/* Note / Remarks */}
              {item.note && (
                <div className="mt-2.5 bg-[#f0f4f0] dark:bg-[#202720] p-3 rounded-[6px] text-[14px] text-[#252923] dark:text-[#e8ede9] flex items-start gap-2.5">
                  <MessageSquareQuote className="w-4 h-4 text-[#8ba079] mt-0.5 shrink-0" />
                  <p className="leading-relaxed">{item.note}</p>
                </div>
              )}

              {/* Actor info */}
              <div className="mt-2.5 flex items-center justify-between text-[13px] text-[#576353] dark:text-[#9fae9d] pt-2 border-t border-[#cad5c7]/60 dark:border-[#262f24]">
                <span>
                  Updated by: <strong className="font-medium text-[#252923] dark:text-[#e8ede9]">{item.changedBy}</strong>
                </span>
                {isLatest && (
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8ba079]">
                    Current status
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
