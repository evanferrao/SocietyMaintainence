import React from 'react';
import { prisma } from '@/lib/db';
import { NoticeCard } from '@/components/NoticeCard';
import { Bell, Info } from 'lucide-react';

export default async function ResidentNoticesPage() {
  const notices = await prisma.notice.findMany({
    include: {
      author: {
        select: { name: true, email: true },
      },
    },
    orderBy: [
      { isImportant: 'desc' },
      { createdAt: 'desc' },
    ],
  });

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <Bell className="w-6 h-6 text-blue-600" />
          Society Notice Board
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Stay informed about maintenance schedules, safety guidelines, and society announcements.
        </p>
      </div>

      {/* Notices List */}
      {notices.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center space-y-3">
          <Info className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="font-semibold text-slate-700 text-base">No notices posted yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Management has not published any notices. Check back later for society updates.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {notices.map((notice) => (
            <NoticeCard key={notice.id} notice={notice} />
          ))}
        </div>
      )}
    </div>
  );
}
