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
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Navigation breadcrumb */}
      <div>
        <Link
          href="/complaints"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#576353] dark:text-[#9fae9d] hover:text-[#252923] dark:hover:text-[#e8ede9] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to complaints
        </Link>
      </div>

      {/* Main Detail Header Card */}
      <div className="bg-[#ffffff] dark:bg-[#1a201a] rounded-lg border border-[#cad5c7] dark:border-[#262f24] p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#cad5c7] dark:border-[#262f24]">
          <div>
            <div className="flex items-center gap-2.5 mb-2.5 flex-wrap">
              <span className="text-[13px] font-mono font-medium text-[#7d8b7a] dark:text-[#6d7b6b]">
                #{complaint.id.slice(-8).toUpperCase()}
              </span>
              <span className="font-medium text-[13px] text-[#576353] dark:text-[#9fae9d]">
                {complaint.category}
              </span>
              <span className="text-[#cad5c7] dark:text-[#262f24]">·</span>
              <PriorityBadge priority={complaint.priority} />
              <StatusBadge status={complaint.status} isOverdue={overdue} />
            </div>

            <h1 className="text-2xl sm:text-[26px] font-semibold text-[#252923] dark:text-[#e8ede9] leading-snug">
              {complaint.category} maintenance request
            </h1>
          </div>

          <div className="flex flex-col sm:items-end text-[13px] text-[#576353] dark:text-[#9fae9d] gap-1.5 shrink-0 bg-[#f0f4f0] dark:bg-[#202720] p-3 rounded-[6px]">
            <div className="flex items-center gap-1.5 font-medium">
              <Calendar className="w-4 h-4 text-[#8ba079]" />
              <span>Submitted: {createdDate}</span>
            </div>
            {resolvedDate && (
              <div className="flex items-center gap-1.5 text-[#8ba079] font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>Resolved: {resolvedDate}</span>
              </div>
            )}
          </div>
        </div>

        {/* Description */}
        <div className="py-2">
          <h2 className="text-[13px] font-medium text-[#7d8b7a] dark:text-[#6d7b6b] mb-2">
            Description of issue
          </h2>
          <p className="text-[#252923] dark:text-[#e8ede9] text-[15px] leading-relaxed whitespace-pre-wrap">
            {complaint.description}
          </p>
        </div>

        {/* Attached Photo */}
        {complaint.photoUrl && (
          <div className="pt-4 border-t border-[#cad5c7]/60 dark:border-[#262f24]">
            <h2 className="text-[13px] font-medium text-[#7d8b7a] dark:text-[#6d7b6b] mb-2.5 flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-[#8ba079]" />
              Attached photo
            </h2>
            <div className="inline-block rounded-lg overflow-hidden border border-[#cad5c7] dark:border-[#262f24] max-w-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={complaint.photoUrl}
                alt="Complaint attached photo"
                className="w-full h-auto object-cover max-h-72"
              />
            </div>
          </div>
        )}
      </div>

      {/* Complaint Status History Timeline */}
      <div className="bg-[#ffffff] dark:bg-[#1a201a] rounded-lg border border-[#cad5c7] dark:border-[#262f24] p-6 sm:p-7 space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-[#252923] dark:text-[#e8ede9]">Status history & updates</h2>
          <p className="text-sm text-[#576353] dark:text-[#9fae9d] mt-0.5">
            Chronological record of all actions taken on this complaint
          </p>
        </div>

        <ComplaintTimeline history={complaint.history} />
      </div>
    </div>
  );
}
