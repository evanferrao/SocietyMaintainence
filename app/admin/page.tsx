import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { isOverdue } from '@/lib/overdue';
import { Role, Status } from '@/lib/types';
import { StatsCard } from '@/components/StatsCard';
import { ComplaintCard } from '@/components/ComplaintCard';
import {
  FileText,
  AlertCircle,
  Clock,
  CheckCircle2,
  Flame,
  PlusCircle,
  ArrowRight,
  ShieldCheck,
  Users,
  Bell,
} from 'lucide-react';

export default async function AdminDashboardPage() {
  const session = await getSessionUser();

  if (!session || session.role !== Role.ADMIN) {
    redirect('/login');
  }

  // Fetch all complaints, residents count, notices count
  const [allComplaints, totalResidents, totalNotices] = await Promise.all([
    prisma.complaint.findMany({
      include: {
        resident: { select: { name: true, email: true } },
        _count: { select: { history: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.count({ where: { role: Role.RESIDENT } }),
    prisma.notice.count(),
  ]);

  const totalComplaints = allComplaints.length;
  let openComplaints = 0;
  let inProgressComplaints = 0;
  let resolvedComplaints = 0;
  let overdueComplaints = 0;

  const categoryCounts: Record<string, number> = {};
  const statusCounts: Record<string, number> = {
    [Status.OPEN]: 0,
    [Status.IN_PROGRESS]: 0,
    [Status.RESOLVED]: 0,
  };

  const complaintsWithOverdue = allComplaints.map((c) => {
    const overdue = isOverdue(c);

    if (c.status === Status.OPEN) openComplaints++;
    else if (c.status === Status.IN_PROGRESS) inProgressComplaints++;
    else if (c.status === Status.RESOLVED) resolvedComplaints++;

    statusCounts[c.status] = (statusCounts[c.status] || 0) + 1;
    if (overdue) overdueComplaints++;

    categoryCounts[c.category] = (categoryCounts[c.category] || 0) + 1;

    return {
      ...c,
      isOverdue: overdue,
    };
  });

  const overdueList = complaintsWithOverdue.filter((c) => c.isOverdue);
  const recentComplaints = complaintsWithOverdue.slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 bg-purple-500/20 text-purple-300 border border-purple-400/30 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin Portal
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Society Management Dashboard
          </h1>
          <p className="text-slate-400 text-sm mt-1 max-w-xl">
            Monitor incoming complaints, assign technicians, track overdue items, and publish community notices.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link
            href="/admin/complaints"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-sm transition"
          >
            <FileText className="w-4 h-4" />
            Manage Complaints
          </Link>
          <Link
            href="/admin/notices"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-semibold text-xs transition"
          >
            <PlusCircle className="w-4 h-4" />
            New Notice
          </Link>
        </div>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatsCard
          title="Total Complaints"
          value={totalComplaints}
          icon={FileText}
          color="slate"
        />
        <StatsCard
          title="Open"
          value={openComplaints}
          icon={AlertCircle}
          color="blue"
        />
        <StatsCard
          title="In Progress"
          value={inProgressComplaints}
          icon={Clock}
          color="amber"
        />
        <StatsCard
          title="Resolved"
          value={resolvedComplaints}
          icon={CheckCircle2}
          color="emerald"
        />
        <StatsCard
          title="Overdue"
          value={overdueComplaints}
          icon={Flame}
          color="rose"
          subtitle={overdueComplaints > 0 ? 'Requires attention' : 'All on track'}
        />
      </div>

      {/* Breakdown Section: Category & Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Complaints by Category */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">Complaints by Category</h2>
            <span className="text-xs text-slate-500 font-medium">{Object.keys(categoryCounts).length} categories</span>
          </div>

          {Object.keys(categoryCounts).length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No complaint data yet</p>
          ) : (
            <div className="space-y-2.5">
              {Object.entries(categoryCounts)
                .sort((a, b) => b[1] - a[1])
                .map(([category, count]) => {
                  const percentage = totalComplaints > 0 ? Math.round((count / totalComplaints) * 100) : 0;
                  return (
                    <div key={category} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-slate-700">
                        <span>{category}</span>
                        <span>{count} ({percentage}%)</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-600 rounded-full transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>

        {/* Complaints by Status */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">Complaints by Status</h2>
            <span className="text-xs text-slate-500 font-medium">Current pipeline</span>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl text-center">
              <p className="text-xs font-bold text-blue-700 uppercase">Open</p>
              <p className="text-2xl font-black text-blue-900 mt-1">{openComplaints}</p>
            </div>
            <div className="bg-amber-50 border border-amber-100 p-4 rounded-xl text-center">
              <p className="text-xs font-bold text-amber-700 uppercase">In Progress</p>
              <p className="text-2xl font-black text-amber-900 mt-1">{inProgressComplaints}</p>
            </div>
            <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-xl text-center">
              <p className="text-xs font-bold text-emerald-700 uppercase">Resolved</p>
              <p className="text-2xl font-black text-emerald-900 mt-1">{resolvedComplaints}</p>
            </div>
          </div>

          {/* Quick stats footer */}
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-slate-400" />
              Registered Residents: <strong className="text-slate-800">{totalResidents}</strong>
            </span>
            <span className="flex items-center gap-1">
              <Bell className="w-3.5 h-3.5 text-slate-400" />
              Notices Published: <strong className="text-slate-800">{totalNotices}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Overdue Alert Section */}
      {overdueList.length > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-rose-600" />
              <h2 className="text-base font-bold text-rose-900">
                Overdue Complaints ({overdueList.length})
              </h2>
            </div>
            <Link
              href="/admin/complaints"
              className="text-xs font-bold text-rose-700 hover:text-rose-800 flex items-center gap-1"
            >
              View all in manager <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <p className="text-xs text-rose-700">
            These complaints have been open for longer than the configured threshold ({process.env.OVERDUE_DAYS || '3'} days) and need immediate attention.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {overdueList.slice(0, 4).map((complaint) => (
              <ComplaintCard
                key={complaint.id}
                complaint={complaint}
                hrefPrefix="/admin/complaints"
              />
            ))}
          </div>
        </div>
      )}

      {/* Recent Complaints */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Recent Complaints</h2>
            <p className="text-xs text-slate-500">Latest issues logged by residents</p>
          </div>
          <Link
            href="/admin/complaints"
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
          >
            All Complaints ({totalComplaints}) <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentComplaints.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
            No complaints submitted yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recentComplaints.map((complaint) => (
              <ComplaintCard
                key={complaint.id}
                complaint={complaint}
                hrefPrefix="/admin/complaints"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
