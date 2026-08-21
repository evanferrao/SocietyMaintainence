'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Status, Priority } from '@/lib/types';
import { StatusBadge } from '@/components/StatusBadge';
import { PriorityBadge } from '@/components/PriorityBadge';
import { ComplaintTimeline, HistoryItem } from '@/components/ComplaintTimeline';
import {
  ArrowLeft,
  Calendar,
  User as UserIcon,
  Mail,
  CheckCircle2,
  Image as ImageIcon,
  Save,
  AlertCircle,
  Sparkles,
} from 'lucide-react';

interface ComplaintDetail {
  id: string;
  category: string;
  description: string;
  photoUrl: string | null;
  status: Status;
  priority: Priority;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  isOverdue: boolean;
  resident: {
    id: string;
    name: string;
    email: string;
  };
  history: HistoryItem[];
}

export default function AdminComplaintDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [complaint, setComplaint] = useState<ComplaintDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Form states
  const [selectedStatus, setSelectedStatus] = useState<Status>(Status.OPEN);
  const [selectedPriority, setSelectedPriority] = useState<Priority>(Priority.LOW);
  const [note, setNote] = useState('');

  const fetchComplaint = useCallback(async () => {
    if (!id) return;
    try {
      const res = await fetch(`/api/complaints/${id}`);
      if (!res.ok) throw new Error('Failed to load complaint');
      const data = await res.json();
      setComplaint(data.complaint);
      setSelectedStatus(data.complaint.status);
      setSelectedPriority(data.complaint.priority);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error fetching complaint');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let ignore = false;
    async function loadData() {
      if (!id) return;
      try {
        const res = await fetch(`/api/complaints/${id}`);
        if (!res.ok) throw new Error('Failed to load complaint');
        const data = await res.json();
        if (!ignore) {
          setComplaint(data.complaint);
          setSelectedStatus(data.complaint.status);
          setSelectedPriority(data.complaint.priority);
        }
      } catch (err: unknown) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : 'Error fetching complaint');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }
    loadData();
    return () => {
      ignore = true;
    };
  }, [id]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setUpdating(true);

    try {
      const res = await fetch(`/api/admin/complaints/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: selectedStatus,
          priority: selectedPriority,
          note: note.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to update complaint');
      }

      setSuccessMsg('Complaint updated successfully & resident notified!');
      setNote('');
      await fetchComplaint();
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-sm text-[#576353] dark:text-[#9fae9d]">
        Loading complaint details...
      </div>
    );
  }

  if (!complaint) {
    return (
      <div className="py-20 text-center space-y-4">
        <h2 className="text-xl font-bold text-[#252923] dark:text-[#e8ede9]">Complaint Not Found</h2>
        <Link href="/admin/complaints" className="text-sm font-semibold text-[#526d42] dark:text-[#9fb48d] hover:underline">
          Return to complaints
        </Link>
      </div>
    );
  }

  const createdDate = new Date(complaint.createdAt).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Breadcrumb */}
      <div>
        <Link
          href="/admin/complaints"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#576353] dark:text-[#9fae9d] hover:text-[#252923] dark:hover:text-[#e8ede9] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to all complaints
        </Link>
      </div>

      {/* Main Complaint Info Card */}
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
              <StatusBadge status={complaint.status} isOverdue={complaint.isOverdue} />
            </div>

            <h1 className="text-2xl sm:text-[26px] font-semibold text-[#252923] dark:text-[#e8ede9] leading-snug">
              {complaint.category} maintenance request
            </h1>
          </div>

          {/* Resident Contact Info */}
          <div className="bg-[#f0f4f0] dark:bg-[#202720] p-3.5 rounded-[6px] text-[13px] space-y-1.5 shrink-0">
            <div className="font-medium text-[#7d8b7a] dark:text-[#9fae9d] text-[12px] mb-0.5">
              Resident details
            </div>
            <div className="flex items-center gap-1.5 font-medium text-[#252923] dark:text-[#e8ede9]">
              <UserIcon className="w-4 h-4 text-[#8ba079]" />
              <span>{complaint.resident.name}</span>
            </div>
            <div className="flex items-center gap-1.5 text-[#576353] dark:text-[#9fae9d]">
              <Mail className="w-4 h-4 text-[#8ba079]" />
              <span>{complaint.resident.email}</span>
            </div>
            <div className="flex items-center gap-1.5 text-[#7d8b7a] dark:text-[#6d7b6b] pt-0.5">
              <Calendar className="w-4 h-4" />
              <span>{createdDate}</span>
            </div>
          </div>
        </div>

        {/* Description */}
        <div className="py-2">
          <h2 className="text-[13px] font-medium text-[#7d8b7a] dark:text-[#9fae9d] mb-2">
            Resident description
          </h2>
          <p className="text-[#252923] dark:text-[#e8ede9] text-[15px] leading-relaxed whitespace-pre-wrap">
            {complaint.description}
          </p>
        </div>

        {/* Attached Photo */}
        {complaint.photoUrl && (
          <div className="pt-4 border-t border-[#cad5c7]/60 dark:border-[#262f24]">
            <h2 className="text-[13px] font-medium text-[#7d8b7a] dark:text-[#9fae9d] mb-2.5 flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-[#8ba079]" />
              Attached photo
            </h2>
            <div className="inline-block rounded-lg overflow-hidden border border-[#cad5c7] dark:border-[#262f24] max-w-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={complaint.photoUrl}
                alt="Complaint attached"
                className="w-full h-auto object-cover max-h-72"
              />
            </div>
          </div>
        )}
      </div>

      {/* Admin Action Card: Update Status & Priority */}
      <div className="bg-[#ffffff] dark:bg-[#1a201a] rounded-lg border border-[#cad5c7] dark:border-[#262f24] p-6 sm:p-7 space-y-5">
        <div className="border-b border-[#cad5c7] dark:border-[#262f24] pb-3">
          <h2 className="text-lg font-semibold text-[#252923] dark:text-[#e8ede9]">
            Admin action: Update status & priority
          </h2>
          <p className="text-sm text-[#576353] dark:text-[#9fae9d] mt-0.5">
            Status transitions automatically record history and send an email update to the resident.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-[6px] bg-[#fbf0ec] dark:bg-[#302019] text-[#975d44] dark:text-[#c4795c] flex items-start gap-2 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 rounded-[6px] bg-[#f0f4f0] dark:bg-[#202720] text-[#252923] dark:text-[#e8ede9] flex items-start gap-2 text-sm">
            <CheckCircle2 className="w-4 h-4 text-[#8ba079] shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleUpdate} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Status Selector */}
            <div>
              <label className="block text-[13px] font-medium text-[#576353] dark:text-[#9fae9d] mb-1.5">
                Complaint status
              </label>
              <select
                id="admin-status-select"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as Status)}
                className="w-full px-3 py-2 rounded-[6px] border border-[#cad5c7] dark:border-[#262f24] text-[#252923] dark:text-[#e8ede9] bg-[#ffffff] dark:bg-[#1a201a] text-sm font-medium focus:ring-1 focus:ring-[#8ba079] focus:outline-hidden"
              >
                <option value={Status.OPEN}>Open (Awaiting action)</option>
                <option value={Status.IN_PROGRESS}>In progress (Working / Assigned)</option>
                <option value={Status.RESOLVED}>Resolved (Issue completed)</option>
              </select>
            </div>

            {/* Priority Selector */}
            <div>
              <label className="block text-[13px] font-medium text-[#576353] dark:text-[#9fae9d] mb-1.5">
                Priority level
              </label>
              <select
                id="admin-priority-select"
                value={selectedPriority}
                onChange={(e) => setSelectedPriority(e.target.value as Priority)}
                className="w-full px-3 py-2 rounded-[6px] border border-[#cad5c7] dark:border-[#262f24] text-[#252923] dark:text-[#e8ede9] bg-[#ffffff] dark:bg-[#1a201a] text-sm font-medium focus:ring-1 focus:ring-[#8ba079] focus:outline-hidden"
              >
                <option value={Priority.LOW}>Low</option>
                <option value={Priority.MEDIUM}>Medium</option>
                <option value={Priority.HIGH}>High</option>
              </select>
            </div>
          </div>

          {/* Optional Action Note */}
          <div>
            <label className="block text-[13px] font-medium text-[#576353] dark:text-[#9fae9d] mb-1.5">
              Status change note / technician remark (optional)
            </label>
            <input
              id="admin-note-input"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Technician assigned for 2:30 PM inspection / Tap valve replaced"
              className="w-full px-3.5 py-2.5 rounded-[6px] border border-[#cad5c7] dark:border-[#262f24] text-[#252923] dark:text-[#e8ede9] placeholder:text-[#7d8b7a] dark:placeholder:text-[#6d7b6b] text-sm bg-[#ffffff] dark:bg-[#1a201a] focus:ring-1 focus:ring-[#8ba079] focus:outline-hidden"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button
              id="admin-save-update-btn"
              type="submit"
              disabled={updating}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#8ba079] hover:bg-[#718661] disabled:opacity-50 text-white dark:text-[#121611] font-medium text-sm rounded-[6px] transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {updating ? 'Saving update...' : 'Save & record history'}
            </button>
          </div>
        </form>
      </div>

      {/* History Timeline */}
      <div className="bg-[#ffffff] dark:bg-[#1a201a] rounded-lg border border-[#cad5c7] dark:border-[#262f24] p-6 sm:p-7 space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-[#252923] dark:text-[#e8ede9]">Audit history & timeline</h2>
          <p className="text-sm text-[#576353] dark:text-[#9fae9d] mt-0.5">
            Full history of status transitions and notes logged for this complaint
          </p>
        </div>

        <ComplaintTimeline history={complaint.history} />
      </div>
    </div>
  );
}
