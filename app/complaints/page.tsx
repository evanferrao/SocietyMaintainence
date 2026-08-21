import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { Prisma } from '@prisma/client';
import { isOverdue } from '@/lib/overdue';
import { Role, Status, COMPLAINT_CATEGORIES } from '@/lib/types';
import { ComplaintCard } from '@/components/ComplaintCard';
import { PlusCircle, FileText, Filter } from 'lucide-react';

interface ComplaintsPageProps {
  searchParams: Promise<{
    status?: string;
    category?: string;
  }>;
}

const CATEGORIES = ['ALL', ...COMPLAINT_CATEGORIES];

export default async function ResidentComplaintsPage({ searchParams }: ComplaintsPageProps) {
  const session = await getSessionUser();

  if (!session) {
    redirect('/login');
  }

  if (session.role === Role.ADMIN) {
    redirect('/admin/complaints');
  }

  const { status, category } = await searchParams;

  const where: Prisma.ComplaintWhereInput = {
    residentId: session.userId,
  };

  if (status && status !== 'ALL') {
    where.status = status as Status;
  }

  if (category && category !== 'ALL') {
    where.category = category;
  }

  const rawComplaints = await prisma.complaint.findMany({
    where,
    include: {
      _count: { select: { history: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const complaints = rawComplaints.map((c) => ({
    ...c,
    isOverdue: isOverdue(c),
  }));

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#cad5c7] dark:border-[#262f24]">
        <div>
          <h1 className="text-[30px] sm:text-[32px] font-semibold text-[#252923] dark:text-[#e8ede9] tracking-tight leading-tight">
            My complaints
          </h1>
          <p className="text-sm sm:text-[15px] text-[#576353] dark:text-[#9fae9d] mt-1">
            View status history and track resolutions for your requests
          </p>
        </div>

        <Link
          href="/complaints/new"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-[#8ba079] hover:bg-[#718661] text-white dark:text-[#121611] font-medium text-sm rounded-[6px] transition shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          New complaint
        </Link>
      </div>

      {/* Filter Bar */}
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

              return (
                <Link
                  key={st}
                  href={`/complaints?${queryParams.toString()}`}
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

              return (
                <Link
                  key={cat}
                  href={`/complaints?${queryParams.toString()}`}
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
      </div>

      {/* Complaints List */}
      {complaints.length === 0 ? (
        <div className="bg-[#ffffff] dark:bg-[#1a201a] rounded-lg border border-[#cad5c7] dark:border-[#262f24] p-10 text-center space-y-2.5">
          <FileText className="w-8 h-8 text-[#7d8b7a] dark:text-[#6d7b6b] mx-auto" />
          <h3 className="font-semibold text-[#252923] dark:text-[#e8ede9] text-base">No complaints match your filters</h3>
          <p className="text-sm text-[#576353] dark:text-[#9fae9d] max-w-sm mx-auto">
            Try adjusting your filters above or submit a new maintenance request.
          </p>
          <Link
            href="/complaints/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#8ba079] hover:bg-[#718661] text-white dark:text-[#121611] rounded-[6px] text-sm font-medium transition"
          >
            <PlusCircle className="w-4 h-4" />
            Create complaint
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {complaints.map((complaint) => (
            <ComplaintCard
              key={complaint.id}
              complaint={complaint}
              hrefPrefix="/complaints"
            />
          ))}
        </div>
      )}
    </div>
  );
}
