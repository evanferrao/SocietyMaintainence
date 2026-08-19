import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { isOverdue } from '@/lib/overdue';
import { Role, Status } from '@/lib/types';
import { StatsCard } from '@/components/StatsCard';
import { ComplaintCard } from '@/components/ComplaintCard';
import { NoticeCard } from '@/components/NoticeCard';
import { PlusCircle, FileText, AlertCircle, Clock, CheckCircle2, Bell, ArrowRight } from 'lucide-react';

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
        author: { select: { name: true, email: true } },
      },
      orderBy: [{ isImportant: 'desc' }, { createdAt: 'desc' }],
      take: 3,
    }),
  ]);

  const totalComplaints = complaints.length;
  const openComplaints = complaints.filter((c) => c.status === Status.OPEN).length;
  const inProgressComplaints = complaints.filter((c) => c.status === Status.IN_PROGRESS).length;
  const resolvedComplaints = complaints.filter((c) => c.status === Status.RESOLVED).length;

  const complaintsWithOverdue = complaints.map((c) => ({
    ...c,
    isOverdue: isOverdue(c),
  }));

  const recentComplaints = complaintsWithOverdue.slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-linear-to-r from-blue-600 to-indigo-700 rounded-2xl p-6 sm:p-8 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <span className="inline-block px-3 py-1 bg-white/20 rounded-full text-xs font-semibold uppercase tracking-wider mb-2">
            Resident Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {session.name}!
          </h1>
          <p className="text-blue-100 text-sm mt-1 max-w-xl">
            Track your society maintenance requests, monitor status updates, and stay updated with community notices.
          </p>
        </div>

        <Link
          href="/complaints/new"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white text-blue-700 font-bold text-sm shadow-md hover:bg-blue-50 transition shrink-0"
        >
          <PlusCircle className="w-5 h-5 text-blue-600" />
          Raise New Complaint
        </Link>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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
      </div>

      {/* Main Grid: Recent Complaints & Notices */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Recent Complaints */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Your Recent Complaints</h2>
              <p className="text-xs text-slate-500">Track and view status updates</p>
            </div>
            {totalComplaints > 0 && (
              <Link
                href="/complaints"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                View all ({totalComplaints}) <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

          {recentComplaints.length === 0 ? (
            <div className="bg-white rounded-xl border border-dashed border-slate-300 p-8 text-center space-y-3">
              <FileText className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="font-semibold text-slate-700 text-sm">No complaints submitted yet</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Need something repaired or resolved in the society? Submit your first request below.
              </p>
              <Link
                href="/complaints/new"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 transition"
              >
                <PlusCircle className="w-4 h-4" />
                Submit Request
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {recentComplaints.map((complaint) => (
                <ComplaintCard
                  key={complaint.id}
                  complaint={complaint}
                  hrefPrefix="/complaints"
                />
              ))}
            </div>
          )}
        </div>

        {/* Right 1 Col: Latest Notices */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Bell className="w-4 h-4 text-blue-600" />
                Society Notices
              </h2>
              <p className="text-xs text-slate-500">Updates from management</p>
            </div>
            <Link
              href="/notices"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              All notices <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {notices.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-6 text-center text-xs text-slate-500">
              No notices published right now.
            </div>
          ) : (
            <div className="space-y-3">
              {notices.map((notice) => (
                <NoticeCard key={notice.id} notice={notice} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
