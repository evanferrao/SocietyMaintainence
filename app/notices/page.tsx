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
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="pb-5 border-b border-[#cad5c7] dark:border-[#262f24]">
        <h1 className="text-[30px] sm:text-[32px] font-semibold text-[#252923] dark:text-[#e8ede9] tracking-tight leading-tight flex items-center gap-2.5">
          <Bell className="w-6 h-6 text-[#8ba079]" />
          Society notice board
        </h1>
        <p className="text-sm sm:text-[15px] text-[#576353] dark:text-[#9fae9d] mt-1">
          Maintenance schedules, safety guidelines, and society announcements
        </p>
      </div>

      {/* Notices List */}
      {notices.length === 0 ? (
        <div className="bg-[#ffffff] dark:bg-[#1a201a] rounded-lg border border-[#cad5c7] dark:border-[#262f24] p-10 text-center space-y-2">
          <Info className="w-8 h-8 text-[#7d8b7a] dark:text-[#6d7b6b] mx-auto" />
          <h3 className="font-semibold text-[#252923] dark:text-[#e8ede9] text-base">No notices posted yet</h3>
          <p className="text-sm text-[#576353] dark:text-[#9fae9d] max-w-sm mx-auto">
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
