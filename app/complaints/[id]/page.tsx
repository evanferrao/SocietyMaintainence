import React from 'react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { isOverdue } from '@/lib/overdue';
import { StatusBadge } from '@/components/StatusBadge';
import { PriorityBadge } from '@/components/PriorityBadge';
import { ComplaintTimeline } from '@/components/ComplaintTimeline';
import { Role } from '@/lib/types';
import { ArrowLeft, Calendar, CheckCircle2, Image as ImageIcon } from 'lucide-react';

interface ComplaintDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ResidentComplaintDetailPage({ params }: ComplaintDetailPageProps) {
  const session = await getSessionUser();

  if (!session) {
    redirect('/login');
  }

  const { id } = await params;

  const complaint = await prisma.complaint.findUnique({
    where: { id },
    include: {
      resident: { select: { id: true, name: true, email: true } },
      history: { orderBy: { createdAt: 'asc' } },
    },
  });

  if (!complaint) {
    notFound();
  }

  // Resident role check
  if (session.role === Role.RESIDENT && complaint.residentId !== session.userId) {
    redirect('/complaints');
  }

  const overdue = isOverdue(complaint);
  const createdDate = new Date(complaint.createdAt).toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const resolvedDate = complaint.resolvedAt
    ? new Date(complaint.resolvedAt).toLocaleDateString(undefined, {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Navigation breadcrumb */}
      <div>
        <Link
          href="/complaints"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to My Complaints
        </Link>
      </div>

      {/* Main Detail Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="text-xs font-mono font-bold text-slate-400">
                #{complaint.id.slice(-8).toUpperCase()}
              </span>
              <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700">
                {complaint.category}
              </span>
              <StatusBadge status={complaint.status} isOverdue={overdue} />
              <PriorityBadge priority={complaint.priority} />
            </div>

            <h1 className="text-2xl font-extrabold text-slate-900 leading-snug">
              {complaint.category} Maintenance Request
            </h1>
          </div>

          <div className="flex flex-col sm:items-end text-xs text-slate-500 gap-1 shrink-0 bg-slate-50 p-3 rounded-xl border border-slate-100">
            <div className="flex items-center gap-1.5 font-medium">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Submitted: {createdDate}</span>
            </div>
            {resolvedDate && (
              <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Resolved: {resolvedDate}</span>
              </div>
            )}
          </div>
        </div>

        {/* Description */}
        <div className="py-6 border-b border-slate-100">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
            Description of Issue
          </h2>
          <p className="text-slate-800 text-sm leading-relaxed whitespace-pre-wrap">
            {complaint.description}
          </p>
        </div>

        {/* Attached Photo */}
        {complaint.photoUrl && (
          <div className="pt-6">
            <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-blue-600" />
              Attached Photo
            </h2>
            <div className="inline-block rounded-xl overflow-hidden border border-slate-200 shadow-2xs max-w-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={complaint.photoUrl}
                alt="Complaint Attached Photo"
                className="w-full h-auto object-cover max-h-80"
              />
            </div>
          </div>
        )}
      </div>

      {/* Complaint Status History Timeline */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Status History & Updates</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Transparent chronological record of all actions taken on this complaint
          </p>
        </div>

        <ComplaintTimeline history={complaint.history} />
      </div>
    </div>
  );
}
