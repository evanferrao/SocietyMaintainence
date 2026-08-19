import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { isOverdue } from '@/lib/overdue';
import { Role, Status } from '@/lib/types';
import { ComplaintCard } from '@/components/ComplaintCard';
import { StatusBadge } from '@/components/StatusBadge';
import { PriorityBadge } from '@/components/PriorityBadge';
import { Filter, Calendar, FileText, ChevronRight, User as UserIcon } from 'lucide-react';

interface AdminComplaintsPageProps {
  searchParams: Promise<{
    status?: string;
    category?: string;
    dateFrom?: string;
    dateTo?: string;
  }>;
}

const CATEGORIES = [
  'ALL',
  'Plumbing',
  'Electrical',
  'Cleaning',
  'Security',
  'Water',
  'Parking',
  'Other',
];

export default async function AdminComplaintsPage({ searchParams }: AdminComplaintsPageProps) {
  const session = await getSessionUser();

  if (!session || session.role !== Role.ADMIN) {
    redirect('/login');
  }

  const { status, category, dateFrom, dateTo } = await searchParams;

  const where: any = {};

  if (status && status !== 'ALL') {
    where.status = status as Status;
  }

  if (category && category !== 'ALL') {
    where.category = category;
  }

  if (dateFrom || dateTo) {
    where.createdAt = {};
    if (dateFrom) {
      where.createdAt.gte = new Date(dateFrom);
    }
    if (dateTo) {
      const toDate = new Date(dateTo);
      toDate.setHours(23, 59, 59, 999);
      where.createdAt.lte = toDate;
    }
  }

  const rawComplaints = await prisma.complaint.findMany({
    where,
    include: {
      resident: { select: { name: true, email: true } },
      _count: { select: { history: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const complaints = rawComplaints.map((c) => ({
    ...c,
    isOverdue: isOverdue(c),
  }));

  // Sort overdue complaints to the top as required by #6
  complaints.sort((a, b) => {
    if (a.isOverdue && !b.isOverdue) return -1;
    if (!a.isOverdue && b.isOverdue) return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Manage Society Complaints</h1>
        <p className="text-sm text-slate-500 mt-1">
          Review, prioritize, and update status with audit history. Overdue complaints appear at the top.
        </p>
      </div>

      {/* Filter Card */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
          <Filter className="w-3.5 h-3.5" />
          Filter & Search Complaints
        </div>

        {/* Status Filter */}
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs font-medium text-slate-500 mr-1">Status:</span>
          {['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED'].map((st) => {
            const isActive = (status || 'ALL') === st;
            const queryParams = new URLSearchParams();
            if (st !== 'ALL') queryParams.set('status', st);
            if (category && category !== 'ALL') queryParams.set('category', category);
            if (dateFrom) queryParams.set('dateFrom', dateFrom);
            if (dateTo) queryParams.set('dateTo', dateTo);

            return (
              <Link
                key={st}
                href={`/admin/complaints?${queryParams.toString()}`}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition ${
                  isActive
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {st === 'ALL' ? 'All Statuses' : st.replace('_', ' ')}
              </Link>
            );
          })}
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap gap-2 items-center pt-2 border-t border-slate-100">
          <span className="text-xs font-medium text-slate-500 mr-1">Category:</span>
          {CATEGORIES.map((cat) => {
            const isActive = (category || 'ALL') === cat;
            const queryParams = new URLSearchParams();
            if (status && status !== 'ALL') queryParams.set('status', status);
            if (cat !== 'ALL') queryParams.set('category', cat);
            if (dateFrom) queryParams.set('dateFrom', dateFrom);
            if (dateTo) queryParams.set('dateTo', dateTo);

            return (
              <Link
                key={cat}
                href={`/admin/complaints?${queryParams.toString()}`}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition ${
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat === 'ALL' ? 'All Categories' : cat}
              </Link>
            );
          })}
        </div>

        {/* Date Filter Form */}
        <form method="GET" action="/admin/complaints" className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-3">
          {status && status !== 'ALL' && <input type="hidden" name="status" value={status} />}
          {category && category !== 'ALL' && <input type="hidden" name="category" value={category} />}

          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>Date Range:</span>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="date"
              name="dateFrom"
              defaultValue={dateFrom || ''}
              className="px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white text-slate-800"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              name="dateTo"
              defaultValue={dateTo || ''}
              className="px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white text-slate-800"
            />
            <button
              type="submit"
              className="px-3 py-1 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-md transition"
            >
              Apply Dates
            </button>
            {(dateFrom || dateTo) && (
              <Link
                href={`/admin/complaints?${status ? `status=${status}&` : ''}${category ? `category=${category}` : ''}`}
                className="text-xs text-rose-600 hover:underline ml-1"
              >
                Clear Dates
              </Link>
            )}
          </div>
        </form>
      </div>

      {/* Complaints List Table / Grid */}
      {complaints.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-slate-300 p-12 text-center space-y-2">
          <FileText className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="font-semibold text-slate-700 text-base">No complaints match your filters</h3>
          <p className="text-xs text-slate-500">Try adjusting your filters above.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="text-xs text-slate-500 font-medium flex items-center justify-between px-1">
            <span>Showing {complaints.length} complaint(s)</span>
            <span className="text-slate-400">Click any card or row to update status & priority</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {complaints.map((complaint) => (
              <ComplaintCard
                key={complaint.id}
                complaint={complaint}
                hrefPrefix="/admin/complaints"
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
