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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">My Complaints</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            View status history and track resolutions for your requests
          </p>
        </div>

        <Link
          href="/complaints/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-lg shadow-sm transition"
        >
          <PlusCircle className="w-4 h-4" />
          New Complaint
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
          <Filter className="w-3.5 h-3.5" />
          Filter Complaints
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <span className="text-xs font-medium text-slate-500 self-center mr-1">Status:</span>
          {['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED'].map((st) => {
            const isActive = (status || 'ALL') === st;
            const queryParams = new URLSearchParams();
            if (st !== 'ALL') queryParams.set('status', st);
            if (category && category !== 'ALL') queryParams.set('category', category);

            return (
              <Link
                key={st}
                href={`/complaints?${queryParams.toString()}`}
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

        <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-100">
          <span className="text-xs font-medium text-slate-500 self-center mr-1">Category:</span>
          {CATEGORIES.map((cat) => {
            const isActive = (category || 'ALL') === cat;
            const queryParams = new URLSearchParams();
            if (status && status !== 'ALL') queryParams.set('status', status);
            if (cat !== 'ALL') queryParams.set('category', cat);

            return (
              <Link
                key={cat}
                href={`/complaints?${queryParams.toString()}`}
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
      </div>

      {/* Complaints List */}
      {complaints.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-slate-300 p-12 text-center space-y-3">
          <FileText className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="font-semibold text-slate-700 text-base">No complaints match your filters</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try adjusting your filters above or submit a new maintenance request.
          </p>
          <Link
            href="/complaints/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 transition"
          >
            <PlusCircle className="w-4 h-4" />
            Create Complaint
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
