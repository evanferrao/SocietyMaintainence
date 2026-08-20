'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { NoticeCard } from '@/components/NoticeCard';
import { Bell, PlusCircle, AlertTriangle, Send, CheckCircle2, AlertCircle } from 'lucide-react';

interface NoticeItem {
  id: string;
  title: string;
  content: string;
  isImportant: boolean;
  createdAt: string;
  author: {
    name: string;
    email: string;
  };
}

export default function AdminNoticesPage() {
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Form fields
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isImportant, setIsImportant] = useState(false);

  const fetchNotices = useCallback(async () => {
    try {
      const res = await fetch('/api/notices');
      if (!res.ok) throw new Error('Failed to load notices');
      const data = await res.json();
      setNotices(data.notices || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error loading notices');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    async function loadData() {
      try {
        const res = await fetch('/api/notices');
        if (!res.ok) throw new Error('Failed to load notices');
        const data = await res.json();
        if (!ignore) {
          setNotices(data.notices || []);
        }
      } catch (err: unknown) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : 'Error loading notices');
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
  }, []);

  const handleCreateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setError('Title and content are required');
      return;
    }

    setError('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/admin/notices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          content,
          isImportant,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to publish notice');
      }

      setSuccessMsg(
        isImportant
          ? 'Important notice published and email notifications sent to residents!'
          : 'Notice published successfully!'
      );
      setTitle('');
      setContent('');
      setIsImportant(false);
      await fetchNotices();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create notice');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <Bell className="w-6 h-6 text-blue-600" />
          Manage Society Notices
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Publish announcements to the community board and broadcast important alerts to residents.
        </p>
      </div>

      {/* Create Notice Form Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="border-b border-slate-100 pb-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-blue-600" />
            Publish New Notice
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Notices appear immediately on all resident notice boards.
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

        <form onSubmit={handleCreateNotice} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Notice Title <span className="text-rose-500">*</span>
            </label>
            <input
              id="notice-title-input"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Water Tank Cleaning & Supply Interruption"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 placeholder:text-slate-400 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Notice Content <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="notice-content-input"
              rows={4}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Provide detailed information regarding timing, impacted wings, or precautionary instructions..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-slate-900 placeholder:text-slate-400 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          {/* Important Checkbox */}
          <div className="bg-amber-50/50 border border-amber-200/80 p-4 rounded-xl flex items-start gap-3">
            <input
              id="notice-important-checkbox"
              type="checkbox"
              checked={isImportant}
              onChange={(e) => setIsImportant(e.target.checked)}
              className="w-4 h-4 mt-0.5 rounded border-amber-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
            />
            <label htmlFor="notice-important-checkbox" className="text-xs text-slate-700 cursor-pointer">
              <span className="font-bold text-amber-900 block mb-0.5 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 inline" />
                Mark as Important
              </span>
              Pins this notice at the very top of the board and sends an email notification to all registered residents.
            </label>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              id="publish-notice-btn"
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold text-sm rounded-lg shadow-sm transition"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Publishing...' : 'Publish Notice'}
            </button>
          </div>
        </form>
      </div>

      {/* Published Notices List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Published Notices ({notices.length})</h2>
          <span className="text-xs text-slate-500">Important notices are displayed first</span>
        </div>

        {loading ? (
          <div className="py-8 text-center text-xs text-slate-500">Loading notices...</div>
        ) : notices.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
            No notices published yet.
          </div>
        ) : (
          <div className="space-y-4">
            {notices.map((notice) => (
              <NoticeCard key={notice.id} notice={notice} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
