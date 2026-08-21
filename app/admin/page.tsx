import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { isOverdue } from '@/lib/overdue';
import { Role, Status, Priority } from '@/lib/types';
import { StatusBadge } from '@/components/StatusBadge';
import { PriorityBadge } from '@/components/PriorityBadge';
import {
  FileText,
  PlusCircle,
  ArrowRight,
} from 'lucide-react';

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

export default async function AdminDashboardPage() {
  const session = await getSessionUser();

  if (!session || session.role !== Role.ADMIN) {
    redirect('/login');
  }

  // Fetch complaints, residents count, notices
  const [allComplaints, totalResidents, totalNotices, recentNotices] = await Promise.all([
    prisma.complaint.findMany({
      include: {
        resident: { select: { name: true, email: true } },
        _count: { select: { history: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.count({ where: { role: Role.RESIDENT } }),
    prisma.notice.count(),
    prisma.notice.findMany({
      include: {
        author: { select: { name: true } },
      },
      orderBy: [{ isImportant: 'desc' }, { createdAt: 'desc' }],
      take: 4,
    }),
  ]);

  const totalComplaints = allComplaints.length;
  let openComplaints = 0;
  let inProgressComplaints = 0;
  let resolvedComplaints = 0;
  let overdueComplaints = 0;

  const categoryCounts: Record<string, number> = {};

  const complaintsWithOverdue = allComplaints.map((c) => {
    const overdue = isOverdue(c);

    if (c.status === Status.OPEN) openComplaints++;
    else if (c.status === Status.IN_PROGRESS) inProgressComplaints++;
    else if (c.status === Status.RESOLVED) resolvedComplaints++;

    if (overdue) overdueComplaints++;

    categoryCounts[c.category] = (categoryCounts[c.category] || 0) + 1;

    return {
      ...c,
      isOverdue: overdue,
    };
  });

  // Actionable complaints: overdue or high priority (not resolved)
  const requiringAttention = complaintsWithOverdue.filter(
    (c) => c.isOverdue || (c.priority === Priority.HIGH && c.status !== Status.RESOLVED)
  );

  requiringAttention.sort((a, b) => {
    if (a.isOverdue && !b.isOverdue) return -1;
    if (!a.isOverdue && b.isOverdue) return 1;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  const recentComplaints = complaintsWithOverdue.slice(0, 6);

  return (
    <div className="space-y-8">
      {/* 1. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#cad5c7] dark:border-[#262f24]">
        <div>
          <h1 className="text-[30px] sm:text-[32px] font-semibold text-[#252923] dark:text-[#e8ede9] tracking-tight leading-tight">
            Society management
          </h1>
          <p className="text-sm sm:text-[15px] text-[#576353] dark:text-[#9fae9d] mt-1">
            Operational overview, complaints requiring attention, and notices
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            href="/admin/complaints"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] bg-[#8ba079] hover:bg-[#718661] text-white dark:text-[#121611] font-medium text-sm transition"
          >
            <FileText className="w-4 h-4" />
            Manage complaints
          </Link>
          <Link
            href="/admin/notices"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] bg-[#ffffff] dark:bg-[#1a201a] border border-[#cad5c7] dark:border-[#262f24] hover:bg-[#f0f4f0] dark:hover:bg-[#202720] text-[#252923] dark:text-[#e8ede9] font-medium text-sm transition"
          >
            <PlusCircle className="w-4 h-4 text-[#8ba079]" />
            New notice
          </Link>
        </div>
      </div>

      {/* 2. Complaints Requiring Attention (Prominent Top Section) */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg sm:text-[20px] font-semibold text-[#252923] dark:text-[#e8ede9]">
              Complaints requiring attention
            </h2>
            {requiringAttention.length > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-[12px] font-semibold bg-[#fbf0ec] dark:bg-[#302019] text-[#975d44] dark:text-[#c4795c]">
                {requiringAttention.length} item{requiringAttention.length > 1 ? 's' : ''}
              </span>
            )}
          </div>
          <Link
            href="/admin/complaints"
            className="text-sm font-medium text-[#8ba079] hover:underline flex items-center gap-1"
          >
            View all in manager <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {requiringAttention.length === 0 ? (
          <div className="py-4 px-4 bg-[#ffffff] dark:bg-[#1a201a] border border-[#cad5c7] dark:border-[#262f24] rounded-lg text-sm text-[#576353] dark:text-[#9fae9d]">
            No complaints currently overdue or flagged high priority.
          </div>
        ) : (
          <div className="bg-[#ffffff] dark:bg-[#1a201a] border border-[#cad5c7] dark:border-[#262f24] rounded-lg overflow-hidden shadow-2xs">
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
                  {requiringAttention.map((c) => (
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
                          {c.resident?.name || 'Unknown resident'}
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
                          href={`/admin/complaints/${c.id}`}
                          className="inline-flex items-center gap-0.5 text-sm font-medium text-[#8ba079] hover:underline"
                        >
                          Review <ArrowRight className="w-3.5 h-3.5" />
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

      {/* 3. Compact Complaint Statistics (Subtle single row with comfortable spacing) */}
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
          <span className="text-[#cad5c7] dark:text-[#262f24]" aria-hidden="true">·</span>
          <span className={`inline-flex items-center gap-1.5 ${overdueComplaints > 0 ? 'text-[#975d44] dark:text-[#c4795c]' : ''}`}>
            <strong className="text-[15px] font-semibold">{overdueComplaints}</strong>
            <span className="text-[13px]">Overdue</span>
          </span>
        </div>
      </section>

      {/* 4. Recent Complaints */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-[20px] font-semibold text-[#252923] dark:text-[#e8ede9]">
            Recent complaints
          </h2>
          <Link
            href="/admin/complaints"
            className="text-sm font-medium text-[#8ba079] hover:underline flex items-center gap-1"
          >
            All complaints ({totalComplaints}) <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentComplaints.length === 0 ? (
          <div className="py-6 px-4 bg-[#ffffff] dark:bg-[#1a201a] border border-[#cad5c7] dark:border-[#262f24] rounded-lg text-sm text-[#576353] dark:text-[#9fae9d] text-center">
            No complaints submitted yet.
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
                  {recentComplaints.map((c) => (
                    <tr
                      key={c.id}
                      className="hover:bg-[#f7faf7] dark:hover:bg-[#202720] transition-colors"
                    >
                      <td className="py-3.5 px-4 max-w-xs sm:max-w-md">
                        <div className="text-[15px] font-semibold text-[#252923] dark:text-[#e8ede9] leading-snug truncate">
                          {c.description}
                        </div>
                        <div className="text-[13px] text-[#7d8b7a] dark:text-[#6d7b6b] mt-1">
                          {c.resident?.name || 'Unknown resident'}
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
                          href={`/admin/complaints/${c.id}`}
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

      {/* 5. Category & Status Analytics */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
        {/* Status Breakdown */}
        <div className="bg-[#ffffff] dark:bg-[#1a201a] border border-[#cad5c7] dark:border-[#262f24] rounded-lg p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#cad5c7] dark:border-[#262f24] pb-3">
            <h2 className="text-base font-semibold text-[#252923] dark:text-[#e8ede9]">
              Complaints by status
            </h2>
            <span className="text-[13px] text-[#7d8b7a] dark:text-[#6d7b6b]">Current pipeline</span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-[6px] bg-[#f0f4f0] dark:bg-[#202720]">
              <span className="text-[13px] font-medium text-[#576353] dark:text-[#9fae9d] block">Open</span>
              <span className="text-xl font-semibold text-[#252923] dark:text-[#e8ede9] mt-1 block">{openComplaints}</span>
            </div>
            <div className="p-3 rounded-[6px] bg-[#f0f4f0] dark:bg-[#202720]">
              <span className="text-[13px] font-medium text-[#576353] dark:text-[#9fae9d] block">In progress</span>
              <span className="text-xl font-semibold text-[#252923] dark:text-[#e8ede9] mt-1 block">{inProgressComplaints}</span>
            </div>
            <div className="p-3 rounded-[6px] bg-[#f0f4f0] dark:bg-[#202720]">
              <span className="text-[13px] font-medium text-[#576353] dark:text-[#9fae9d] block">Resolved</span>
              <span className="text-xl font-semibold text-[#252923] dark:text-[#e8ede9] mt-1 block">{resolvedComplaints}</span>
            </div>
          </div>

          <div className="pt-3 border-t border-[#cad5c7] dark:border-[#262f24] flex items-center justify-between text-[13px] text-[#576353] dark:text-[#9fae9d]">
            <span>Registered residents: <strong className="font-semibold text-[#252923] dark:text-[#e8ede9]">{totalResidents}</strong></span>
            <span>Published notices: <strong className="font-semibold text-[#252923] dark:text-[#e8ede9]">{totalNotices}</strong></span>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="bg-[#ffffff] dark:bg-[#1a201a] border border-[#cad5c7] dark:border-[#262f24] rounded-lg p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#cad5c7] dark:border-[#262f24] pb-3">
            <h2 className="text-base font-semibold text-[#252923] dark:text-[#e8ede9]">
              Complaints by category
            </h2>
            <span className="text-[13px] text-[#7d8b7a] dark:text-[#6d7b6b]">{Object.keys(categoryCounts).length} categories</span>
          </div>

          {Object.keys(categoryCounts).length === 0 ? (
            <p className="text-sm text-[#7d8b7a] dark:text-[#6d7b6b] py-2 text-center">No category data</p>
          ) : (
            <div className="space-y-2.5">
              {Object.entries(categoryCounts)
                .sort((a, b) => b[1] - a[1])
                .map(([category, count]) => {
                  const percentage = totalComplaints > 0 ? Math.round((count / totalComplaints) * 100) : 0;
                  return (
                    <div key={category} className="space-y-1">
                      <div className="flex justify-between text-[13px] text-[#252923] dark:text-[#e8ede9]">
                        <span className="font-medium">{category}</span>
                        <span className="text-[#7d8b7a] dark:text-[#9fae9d]">{count} ({percentage}%)</span>
                      </div>
                      <div className="w-full h-2 bg-[#f0f4f0] dark:bg-[#202720] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#8ba079] rounded-full"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      </section>

      {/* 6. Notices */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-[20px] font-semibold text-[#252923] dark:text-[#e8ede9]">
            Notices & announcements
          </h2>
          <Link
            href="/admin/notices"
            className="text-sm font-medium text-[#8ba079] hover:underline flex items-center gap-1"
          >
            Manage notices ({totalNotices}) <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentNotices.length === 0 ? (
          <div className="py-4 px-4 bg-[#ffffff] dark:bg-[#1a201a] border border-[#cad5c7] dark:border-[#262f24] rounded-lg text-sm text-[#576353] dark:text-[#9fae9d]">
            No notices published.
          </div>
        ) : (
          <div className="bg-[#ffffff] dark:bg-[#1a201a] border border-[#cad5c7] dark:border-[#262f24] rounded-lg divide-y divide-[#cad5c7] dark:divide-[#262f24]">
            {recentNotices.map((n) => (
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
