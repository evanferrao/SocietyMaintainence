import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { Prisma } from '@prisma/client';
import { isOverdue } from '@/lib/overdue';
import { Role, Status, COMPLAINT_CATEGORIES } from '@/lib/types';
import { ComplaintCard } from '@/components/ComplaintCard';
import { Filter, Calendar, FileText } from 'lucide-react';

interface AdminComplaintsPageProps {
  searchParams: Promise<{
    status?: string;
    category?: string;
    dateFrom?: string;
    dateTo?: string;
  }>;
}

const CATEGORIES = ['ALL', ...COMPLAINT_CATEGORIES];

export default async function AdminComplaintsPage({ searchParams }: AdminComplaintsPageProps) {
  const session = await getSessionUser();

  if (!session || session.role !== Role.ADMIN) {
    redirect('/login');
  }

  const { status, category, dateFrom, dateTo } = await searchParams;

  const where: Prisma.ComplaintWhereInput = {};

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

  // Sort overdue complaints to the top
  complaints.sort((a, b) => {
    if (a.isOverdue && !b.isOverdue) return -1;
    if (!a.isOverdue && b.isOverdue) return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="pb-5 border-b border-[#cad5c7] dark:border-[#262f24]">
        <h1 className="text-[30px] sm:text-[32px] font-semibold text-[#252923] dark:text-[#e8ede9] tracking-tight leading-tight">
          Manage society complaints
        </h1>
        <p className="text-sm sm:text-[15px] text-[#576353] dark:text-[#9fae9d] mt-1">
          Review, prioritize, and update status with audit history. Overdue complaints appear at the top.
        </p>
      </div>

      {/* Filter Card */}
      <div className="bg-[#ffffff] dark:bg-[#1a201a] p-4 sm:p-5 rounded-lg border border-[#cad5c7] dark:border-[#262f24] space-y-3 text-[13px]">
        {/* Status Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[#7d8b7a] dark:text-[#6d7b6b] font-medium w-16 shrink-0">Status:</span>
          <div className="inline-flex rounded-[6px] bg-[#f0f4f0] dark:bg-[#202720] p-0.5">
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
                  className={`px-3 py-1 rounded-[4px] text-[13px] font-medium transition ${
                    isActive
                      ? 'bg-[#ffffff] dark:bg-[#1a201a] text-[#252923] dark:text-[#e8ede9] font-semibold shadow-2xs'
                      : 'text-[#576353] dark:text-[#9fae9d] hover:text-[#252923] dark:hover:text-[#e8ede9]'
                  }`}
                >
                  {st === 'ALL' ? 'All statuses' : st === 'IN_PROGRESS' ? 'In progress' : st === 'OPEN' ? 'Open' : 'Resolved'}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-[#cad5c7]/60 dark:border-[#262f24]">
          <span className="text-[#7d8b7a] dark:text-[#6d7b6b] font-medium w-16 shrink-0">Category:</span>
          <div className="inline-flex flex-wrap rounded-[6px] bg-[#f0f4f0] dark:bg-[#202720] p-0.5 gap-0.5">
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
                  className={`px-2.5 py-0.5 rounded-[4px] text-[13px] font-medium transition ${
                    isActive
                      ? 'bg-[#ffffff] dark:bg-[#1a201a] text-[#252923] dark:text-[#e8ede9] font-semibold shadow-2xs'
                      : 'text-[#576353] dark:text-[#9fae9d] hover:text-[#252923] dark:hover:text-[#e8ede9]'
                  }`}
                >
                  {cat === 'ALL' ? 'All' : cat}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Date Filter Form */}
        <form method="GET" action="/admin/complaints" className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-[#cad5c7]/60 dark:border-[#262f24]">
          {status && status !== 'ALL' && <input type="hidden" name="status" value={status} />}
          {category && category !== 'ALL' && <input type="hidden" name="category" value={category} />}

          <span className="text-[#7d8b7a] dark:text-[#6d7b6b] font-medium w-16 shrink-0">Dates:</span>
          <div className="flex items-center gap-2 flex-wrap">
            <input
              type="date"
              name="dateFrom"
              defaultValue={dateFrom || ''}
              className="px-2.5 py-1 text-[13px] border border-[#cad5c7] dark:border-[#262f24] rounded-[4px] bg-[#ffffff] dark:bg-[#1a201a] text-[#252923] dark:text-[#e8ede9]"
            />
            <span className="text-[13px] text-[#7d8b7a] dark:text-[#6d7b6b]">to</span>
            <input
              type="date"
              name="dateTo"
              defaultValue={dateTo || ''}
              className="px-2.5 py-1 text-[13px] border border-[#cad5c7] dark:border-[#262f24] rounded-[4px] bg-[#ffffff] dark:bg-[#1a201a] text-[#252923] dark:text-[#e8ede9]"
            />
            <button
              type="submit"
              className="px-3 py-1 bg-[#8ba079] hover:bg-[#718661] text-white dark:text-[#121611] text-sm font-medium rounded-[4px] transition cursor-pointer"
            >
              Apply
            </button>
            {(dateFrom || dateTo) && (
              <Link
                href={`/admin/complaints?${status ? `status=${status}&` : ''}${category ? `category=${category}` : ''}`}
                className="text-[13px] text-[#975d44] dark:text-[#c4795c] hover:underline ml-1 font-medium"
              >
                Clear
              </Link>
            )}
          </div>
        </form>
      </div>

      {/* Complaints List Table / Grid */}
      {complaints.length === 0 ? (
        <div className="bg-[#ffffff] dark:bg-[#1a201a] rounded-lg border border-[#cad5c7] dark:border-[#262f24] p-10 text-center space-y-2">
          <FileText className="w-8 h-8 text-[#7d8b7a] dark:text-[#6d7b6b] mx-auto" />
          <h3 className="font-semibold text-[#252923] dark:text-[#e8ede9] text-base">No complaints match your filters</h3>
          <p className="text-sm text-[#576353] dark:text-[#9fae9d]">Try adjusting your filters above.</p>
        </div>
      ) : (
        <div className="space-y-3.5">
          <div className="text-[13px] text-[#576353] dark:text-[#9fae9d] font-medium flex items-center justify-between px-0.5">
            <span>Showing {complaints.length} complaint(s)</span>
            <span className="text-[#7d8b7a] dark:text-[#6d7b6b]">Click any card to update status & priority</span>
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
