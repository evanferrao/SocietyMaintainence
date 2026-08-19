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
      <div className="py-6 text-center text-sm text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200">
        No status history recorded yet.
      </div>
    );
  }

  return (
    <div className="relative pl-6 space-y-6 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-200">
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
              className={`absolute -left-6 top-1 w-6 h-6 rounded-full border-2 flex items-center justify-center bg-white ${
                isLatest
                  ? 'border-blue-600 ring-4 ring-blue-50 text-blue-600'
                  : 'border-slate-300 text-slate-400'
              }`}
            >
              <div
                className={`w-2 h-2 rounded-full ${
                  isLatest ? 'bg-blue-600' : 'bg-slate-300'
                }`}
              />
            </div>

            {/* Content Container */}
            <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-2xs hover:border-slate-300 transition">
              {/* Header: Status transition + Timestamp */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  {item.oldStatus === item.newStatus ? (
                    <StatusBadge status={item.newStatus} />
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs">
                      <StatusBadge status={item.oldStatus} />
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      <StatusBadge status={item.newStatus} />
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 text-xs text-slate-500 font-medium">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    {formattedDate} at {formattedTime}
                  </span>
                </div>
              </div>

              {/* Note / Remarks */}
              {item.note && (
                <div className="mt-2 bg-slate-50 p-2.5 rounded-md border border-slate-100 text-sm text-slate-700 flex items-start gap-2">
                  <MessageSquareQuote className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <p className="leading-relaxed">{item.note}</p>
                </div>
              )}

              {/* Actor info */}
              <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                <span>
                  Updated by: <strong className="text-slate-700">{item.changedBy}</strong>
                </span>
                {isLatest && (
                  <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                    Current Status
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
