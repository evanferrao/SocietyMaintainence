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
      <div className="py-20 text-center text-sm text-slate-500">
        Loading complaint details...
      </div>
    );
  }

  if (!complaint) {
    return (
      <div className="py-20 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-800">Complaint Not Found</h2>
        <Link href="/admin/complaints" className="text-sm font-semibold text-blue-600 hover:underline">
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
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Breadcrumb */}
      <div>
        <Link
          href="/admin/complaints"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to All Complaints
        </Link>
      </div>

      {/* Main Complaint Info Card */}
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
              <StatusBadge status={complaint.status} isOverdue={complaint.isOverdue} />
              <PriorityBadge priority={complaint.priority} />
            </div>

            <h1 className="text-2xl font-extrabold text-slate-900 leading-snug">
              {complaint.category} Request
            </h1>
          </div>

          {/* Resident Contact Info */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs space-y-1.5 shrink-0">
            <div className="font-bold text-slate-700 uppercase tracking-wider text-[11px] mb-1">
              Resident Details
            </div>
            <div className="flex items-center gap-1.5 font-medium text-slate-800">
              <UserIcon className="w-3.5 h-3.5 text-slate-400" />
              <span>{complaint.resident.name}</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-500">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span>{complaint.resident.email}</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-400 pt-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>{createdDate}</span>
            </div>
          </div>
        </div>

        {/* Description */}
        <div className="py-6 border-b border-slate-100">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
            Resident Description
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
                alt="Complaint Attached"
                className="w-full h-auto object-cover max-h-80"
              />
            </div>
          </div>
        )}
      </div>

      {/* Admin Action Card: Update Status & Priority */}
      <div className="bg-white rounded-2xl border border-blue-200 ring-4 ring-blue-50/50 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-600" />
            Admin Action: Update Status & Priority
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Status transitions automatically record history and send an email update to the resident.
          </p>
        </div>

        {error && (
          <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-3 text-rose-700 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 flex items-start gap-3 text-emerald-700 text-sm">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleUpdate} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Status Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Complaint Status
              </label>
              <select
                id="admin-status-select"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as Status)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 bg-white text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              >
                <option value={Status.OPEN}>OPEN (Awaiting action)</option>
                <option value={Status.IN_PROGRESS}>IN_PROGRESS (Technician assigned / Working)</option>
                <option value={Status.RESOLVED}>RESOLVED (Issue completed)</option>
              </select>
            </div>

            {/* Priority Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Priority Level
              </label>
              <select
                id="admin-priority-select"
                value={selectedPriority}
                onChange={(e) => setSelectedPriority(e.target.value as Priority)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 bg-white text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              >
                <option value={Priority.LOW}>LOW</option>
                <option value={Priority.MEDIUM}>MEDIUM</option>
                <option value={Priority.HIGH}>HIGH</option>
              </select>
            </div>
          </div>

          {/* Optional Action Note */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Status Change Note / Technician Remark (Optional)
            </label>
            <input
              id="admin-note-input"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Technician assigned for 2:30 PM inspection / Tap valve replaced"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 placeholder:text-slate-400 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button
              id="admin-save-update-btn"
              type="submit"
              disabled={updating}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold text-sm rounded-lg shadow-sm transition"
            >
              <Save className="w-4 h-4" />
              {updating ? 'Saving Update...' : 'Save & Record History'}
            </button>
          </div>
        </form>
      </div>

      {/* History Timeline */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Audit History & Timeline</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Full history of status transitions and notes logged for this complaint
          </p>
        </div>

        <ComplaintTimeline history={complaint.history} />
      </div>
    </div>
  );
}
