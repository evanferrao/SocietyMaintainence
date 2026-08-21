import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { isOverdue } from '@/lib/overdue';
import { Role, Status } from '@/lib/types';
import { StatusBadge } from '@/components/StatusBadge';
import { PriorityBadge } from '@/components/PriorityBadge';
import { PlusCircle, ArrowRight } from 'lucide-react';

function formatAge(dateInput: Date | string): string {
  const date = new Date(dateInput);
  const now = new Date();
  const diffMs = Math.max(0, now.getTime() - date.getTime());
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffDay > 0) return `${diffDay}d ago`;
  if (diffHour > 0) return `${diffHour}h ago`;
  if (diffMin > 0) return `${diffMin}m ago`;
  return 'Just now';
}

function formatDate(dateInput: Date | string): string {
  return new Date(dateInput).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default async function ResidentDashboardPage() {
  const session = await getSessionUser();

  if (!session) {
    redirect('/login');
  }

  if (session.role === Role.ADMIN) {
    redirect('/admin');
  }

  // Fetch resident's complaints and recent notices
  const [complaints, notices] = await Promise.all([
    prisma.complaint.findMany({
      where: { residentId: session.userId },
      include: {
        _count: { select: { history: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.notice.findMany({
      include: {
        author: { select: { name: true } },
      },
      orderBy: [{ isImportant: 'desc' }, { createdAt: 'desc' }],
      take: 4,
    }),
  ]);

  const totalComplaints = complaints.length;
  let openComplaints = 0;
  let inProgressComplaints = 0;
  let resolvedComplaints = 0;
  let overdueComplaints = 0;

  const complaintsWithOverdue = complaints.map((c) => {
    const overdue = isOverdue(c);
    if (c.status === Status.OPEN) openComplaints++;
    else if (c.status === Status.IN_PROGRESS) inProgressComplaints++;
    else if (c.status === Status.RESOLVED) resolvedComplaints++;
    if (overdue) overdueComplaints++;

    return {
      ...c,
      isOverdue: overdue,
    };
  });

  return (
    <div className="space-y-8">
      {/* 1. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#cad5c7] dark:border-[#262f24]">
        <div>
          <h1 className="text-[30px] sm:text-[32px] font-semibold text-[#252923] dark:text-[#e8ede9] tracking-tight leading-tight">
            Welcome, {session.name}
          </h1>
          <p className="text-sm sm:text-[15px] text-[#576353] dark:text-[#9fae9d] mt-1">
            Track your maintenance requests and view society notices
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            href="/complaints/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] bg-[#8ba079] hover:bg-[#718661] text-white dark:text-[#121611] font-medium text-sm transition"
          >
            <PlusCircle className="w-4 h-4" />
            New complaint
          </Link>
        </div>
      </div>

      {/* 2. Compact Statistics Strip (shown when resident has complaints) */}
      {totalComplaints > 0 && (
        <section>
          <div className="py-2.5 px-4 bg-[#ffffff]/60 dark:bg-[#1a201a]/60 rounded-[6px] flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#576353] dark:text-[#9fae9d]">
            <span className="inline-flex items-center gap-1.5">
              <strong className="text-[15px] font-semibold text-[#252923] dark:text-[#e8ede9]">{totalComplaints}</strong>
              <span className="text-[13px]">Total</span>
            </span>
            <span className="text-[#cad5c7] dark:text-[#262f24]" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <strong className="text-[15px] font-semibold text-[#252923] dark:text-[#e8ede9]">{openComplaints}</strong>
              <span className="text-[13px]">Open</span>
            </span>
            <span className="text-[#cad5c7] dark:text-[#262f24]" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <strong className="text-[15px] font-semibold text-[#252923] dark:text-[#e8ede9]">{inProgressComplaints}</strong>
              <span className="text-[13px]">In progress</span>
            </span>
            <span className="text-[#cad5c7] dark:text-[#262f24]" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <strong className="text-[15px] font-semibold text-[#252923] dark:text-[#e8ede9]">{resolvedComplaints}</strong>
              <span className="text-[13px]">Resolved</span>
            </span>
            {overdueComplaints > 0 && (
              <>
                <span className="text-[#cad5c7] dark:text-[#262f24]" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 text-[#975d44] dark:text-[#c4795c]">
                  <strong className="text-[15px] font-semibold">{overdueComplaints}</strong>
                  <span className="text-[13px]">Overdue</span>
                </span>
              </>
            )}
          </div>
        </section>
      )}

      {/* 3. My Complaints (Primary Section) */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg sm:text-[20px] font-semibold text-[#252923] dark:text-[#e8ede9]">
              My complaints
            </h2>
            {totalComplaints > 0 && (
              <span className="text-[13px] text-[#7d8b7a] dark:text-[#6d7b6b]">
                ({totalComplaints})
              </span>
            )}
          </div>
          {totalComplaints > 0 && (
            <Link
              href="/complaints"
              className="text-sm font-medium text-[#8ba079] hover:underline flex items-center gap-1"
            >
              All complaints <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {complaintsWithOverdue.length === 0 ? (
          <div className="py-8 px-4 bg-[#ffffff] dark:bg-[#1a201a] border border-[#cad5c7] dark:border-[#262f24] rounded-lg text-sm text-[#576353] dark:text-[#9fae9d] text-center space-y-3">
            <p>You have not submitted any maintenance complaints yet.</p>
            <Link
              href="/complaints/new"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#8ba079] hover:bg-[#718661] text-white dark:text-[#121611] font-medium text-sm rounded-[6px] transition"
            >
              <PlusCircle className="w-4 h-4" />
              Submit request
            </Link>
          </div>
        ) : (
          <div className="bg-[#ffffff] dark:bg-[#1a201a] border border-[#cad5c7] dark:border-[#262f24] rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#cad5c7] dark:border-[#262f24] bg-[#f0f4f0] dark:bg-[#202720] text-[#576353] dark:text-[#9fae9d] text-[13px] font-medium">
                    <th className="py-3 px-4 font-medium">Complaint</th>
                    <th className="py-3 px-4 font-medium">Category</th>
                    <th className="py-3 px-4 font-medium">Priority</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium">Age</th>
                    <th className="py-3 px-4 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#cad5c7] dark:divide-[#262f24]">
                  {complaintsWithOverdue.slice(0, 6).map((c) => (
                    <tr
                      key={c.id}
                      className={`hover:bg-[#f7faf7] dark:hover:bg-[#202720] transition-colors ${
                        c.isOverdue
                          ? 'bg-[#fbf0ec]/25 dark:bg-[#302019]/25 border-l-2 border-l-[#975d44]'
                          : ''
                      }`}
                    >
                      <td className="py-3.5 px-4 max-w-xs sm:max-w-md">
                        <div className="text-[15px] font-semibold text-[#252923] dark:text-[#e8ede9] leading-snug truncate">
                          {c.description}
                        </div>
                        <div className="text-[13px] text-[#7d8b7a] dark:text-[#6d7b6b] mt-1">
                          {c._count?.history ? `${c._count.history} updates` : 'Submitted'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[#576353] dark:text-[#9fae9d] whitespace-nowrap text-[14px]">
                        {c.category}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <PriorityBadge priority={c.priority} />
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={c.status} isOverdue={c.isOverdue} />
                      </td>
                      <td className="py-3.5 px-4 text-[#7d8b7a] dark:text-[#6d7b6b] whitespace-nowrap text-[13px]">
                        {formatAge(c.createdAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <Link
                          href={`/complaints/${c.id}`}
                          className="inline-flex items-center gap-0.5 text-sm font-medium text-[#8ba079] hover:underline"
                        >
                          View <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* 4. Society Notices (Compact Preview) */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-[20px] font-semibold text-[#252923] dark:text-[#e8ede9]">
            Society notices
          </h2>
          <Link
            href="/notices"
            className="text-sm font-medium text-[#8ba079] hover:underline flex items-center gap-1"
          >
            Notice board ({notices.length}) <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {notices.length === 0 ? (
          <div className="py-4 px-4 bg-[#ffffff] dark:bg-[#1a201a] border border-[#cad5c7] dark:border-[#262f24] rounded-lg text-sm text-[#576353] dark:text-[#9fae9d]">
            No notices published right now.
          </div>
        ) : (
          <div className="bg-[#ffffff] dark:bg-[#1a201a] border border-[#cad5c7] dark:border-[#262f24] rounded-lg divide-y divide-[#cad5c7] dark:divide-[#262f24]">
            {notices.map((n) => (
              <div key={n.id} className="p-4 hover:bg-[#f7faf7] dark:hover:bg-[#202720] transition-colors flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <div className="space-y-1 max-w-3xl">
                  <div className="flex items-center gap-2">
                    {n.isImportant && (
                      <span className="px-1.5 py-0.2 rounded-[4px] text-[11px] font-semibold uppercase tracking-wider bg-[#fbf0ec] dark:bg-[#302019] text-[#975d44] dark:text-[#c4795c]">
                        Important
                      </span>
                    )}
                    <h3 className="text-[15px] font-semibold text-[#252923] dark:text-[#e8ede9]">
                      {n.title}
                    </h3>
                  </div>
                  <p className="text-sm text-[#576353] dark:text-[#9fae9d] line-clamp-1">
                    {n.content}
                  </p>
                </div>
                <div className="text-[13px] text-[#7d8b7a] dark:text-[#6d7b6b] shrink-0">
                  {formatDate(n.createdAt)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
