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
      <div className="pb-5 border-b border-[#cad5c7] dark:border-[#262f24]">
        <h1 className="text-[30px] sm:text-[32px] font-semibold text-[#252923] dark:text-[#e8ede9] tracking-tight leading-tight flex items-center gap-2.5">
          <Bell className="w-6 h-6 text-[#8ba079]" />
          Manage society notices
        </h1>
        <p className="text-sm sm:text-[15px] text-[#576353] dark:text-[#9fae9d] mt-1">
          Publish announcements to the community board and broadcast important alerts to residents.
        </p>
      </div>

      {/* Create Notice Form */}
      <div className="bg-[#ffffff] dark:bg-[#1a201a] rounded-lg border border-[#cad5c7] dark:border-[#262f24] p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#252923] dark:text-[#e8ede9] flex items-center gap-2 border-b border-[#cad5c7]/60 dark:border-[#262f24] pb-3">
          <PlusCircle className="w-4 h-4 text-[#8ba079]" />
          Publish new notice
        </h2>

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

        <form onSubmit={handleCreateNotice} className="space-y-4">
          <div>
            <label className="block text-[13px] font-medium text-[#576353] dark:text-[#9fae9d] mb-1.5">
              Notice title <span className="text-[#975d44] dark:text-[#c4795c]">*</span>
            </label>
            <input
              id="notice-title-input"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Water tank cleaning and supply interruption"
              className="w-full px-3 py-2 rounded-[6px] border border-[#cad5c7] dark:border-[#262f24] text-[#252923] dark:text-[#e8ede9] placeholder:text-[#7d8b7a] dark:placeholder:text-[#6d7b6b] text-sm bg-[#ffffff] dark:bg-[#1a201a] focus:ring-1 focus:ring-[#8ba079] focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#576353] dark:text-[#9fae9d] mb-1.5">
              Notice content <span className="text-[#975d44] dark:text-[#c4795c]">*</span>
            </label>
            <textarea
              id="notice-content-input"
              rows={3}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Provide detailed information regarding timing, impacted wings, or instructions..."
              className="w-full px-3 py-2 rounded-[6px] border border-[#cad5c7] dark:border-[#262f24] text-[#252923] dark:text-[#e8ede9] placeholder:text-[#7d8b7a] dark:placeholder:text-[#6d7b6b] text-sm bg-[#ffffff] dark:bg-[#1a201a] focus:ring-1 focus:ring-[#8ba079] focus:outline-hidden"
            />
          </div>

          {/* Important Checkbox (Inline, no nested card) */}
          <div className="flex items-start gap-2.5 pt-1">
            <input
              id="notice-important-checkbox"
              type="checkbox"
              checked={isImportant}
              onChange={(e) => setIsImportant(e.target.checked)}
              className="w-4 h-4 mt-0.5 rounded border-[#cad5c7] text-[#975d44] focus:ring-[#975d44] cursor-pointer accent-[#975d44]"
            />
            <label htmlFor="notice-important-checkbox" className="text-[13px] text-[#576353] dark:text-[#9fae9d] cursor-pointer">
              <span className="font-semibold text-[#975d44] dark:text-[#c4795c]">
                Mark as important
              </span>
              <span className="text-[13px] text-[#7d8b7a] dark:text-[#6d7b6b] block mt-0.5">
                Pins notice at the top and broadcasts notification to all residents.
              </span>
            </label>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              id="publish-notice-btn"
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#8ba079] hover:bg-[#718661] disabled:opacity-50 text-white dark:text-[#121611] font-medium text-sm rounded-[6px] transition cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? 'Publishing...' : 'Publish notice'}
            </button>
          </div>
        </form>
      </div>

      {/* Published Notices List */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-[20px] font-semibold text-[#252923] dark:text-[#e8ede9]">
            Published notices ({notices.length})
          </h2>
          <span className="text-[13px] text-[#7d8b7a] dark:text-[#6d7b6b]">Important notices are pinned first</span>
        </div>

        {loading ? (
          <div className="py-8 text-center text-sm text-[#576353] dark:text-[#9fae9d]">Loading notices...</div>
        ) : notices.length === 0 ? (
          <div className="bg-[#ffffff] dark:bg-[#1a201a] rounded-lg border border-[#cad5c7] dark:border-[#262f24] p-8 text-center text-sm text-[#576353] dark:text-[#9fae9d]">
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
