'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Send, UploadCloud, X, AlertCircle } from 'lucide-react';
import { COMPLAINT_CATEGORIES } from '@/lib/types';

export default function NewComplaintPage() {
  const router = useRouter();
  const [category, setCategory] = useState('Plumbing');
  const [description, setDescription] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size (< 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('Photo size exceeds 5MB limit');
      return;
    }

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setError('Please upload a valid image file (JPG, PNG, or WebP)');
      return;
    }

    setError('');
    setPhotoFile(file);
    const previewUrl = URL.createObjectURL(file);
    setPhotoPreview(previewUrl);
  };

  const removePhoto = () => {
    setPhotoFile(null);
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview);
      setPhotoPreview(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      setError('Please provide a description of the issue');
      return;
    }

    setError('');
    setLoading(true);

    try {
      let photoUrl: string | null = null;

      // 1. Upload photo if selected
      if (photoFile) {
        const formData = new FormData();
        formData.append('photo', photoFile);

        const uploadRes = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });

        if (!uploadRes.ok) {
          const uploadErr = await uploadRes.json();
          throw new Error(uploadErr.error || 'Failed to upload photo');
        }

        const uploadData = await uploadRes.json();
        photoUrl = uploadData.photoUrl;
      }

      // 2. Create complaint
      const complaintRes = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          description,
          photoUrl,
        }),
      });

      const complaintData = await complaintRes.json();

      if (!complaintRes.ok) {
        throw new Error(complaintData.error || 'Failed to register complaint');
      }

      router.push(`/complaints/${complaintData.complaint.id}`);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred while submitting');
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Back button */}
      <div>
        <Link
          href="/complaints"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#576353] dark:text-[#9fae9d] hover:text-[#252923] dark:hover:text-[#e8ede9] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to complaints
        </Link>
      </div>

      {/* Main Form Card */}
      <div className="bg-[#ffffff] dark:bg-[#1a201a] rounded-lg border border-[#cad5c7] dark:border-[#262f24] p-6 sm:p-7 space-y-5">
        <div className="border-b border-[#cad5c7] dark:border-[#262f24] pb-4">
          <h1 className="text-2xl sm:text-[26px] font-semibold text-[#252923] dark:text-[#e8ede9] tracking-tight">
            Submit maintenance complaint
          </h1>
          <p className="text-sm sm:text-[15px] text-[#576353] dark:text-[#9fae9d] mt-1">
            Describe the problem clearly so society management can take prompt action.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-[6px] bg-[#fbf0ec] dark:bg-[#302019] text-[#975d44] dark:text-[#c4795c] flex items-start gap-2.5 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Category */}
          <div>
            <label className="block text-[13px] font-medium text-[#576353] dark:text-[#9fae9d] mb-2">
              Issue category <span className="text-[#975d44] dark:text-[#c4795c]">*</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {COMPLAINT_CATEGORIES.map((cat) => (
                <button
                  type="button"
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`py-2 px-3 rounded-[6px] text-[13px] font-medium border transition text-center cursor-pointer ${
                    category === cat
                      ? 'bg-[#8ba079] text-white dark:text-[#121611] border-[#8ba079] font-semibold'
                      : 'bg-[#f0f4f0] dark:bg-[#202720] text-[#576353] dark:text-[#9fae9d] border-[#cad5c7] dark:border-[#262f24] hover:bg-[#e4ece3] dark:hover:bg-[#2a3229]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-[13px] font-medium text-[#576353] dark:text-[#9fae9d] mb-2">
              Description of problem <span className="text-[#975d44] dark:text-[#c4795c]">*</span>
            </label>
            <textarea
              id="complaint-description"
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Please provide details (e.g. Master bathroom tap is leaking continuously)..."
              className="w-full px-3.5 py-2.5 rounded-[6px] border border-[#cad5c7] dark:border-[#262f24] text-[#252923] dark:text-[#e8ede9] placeholder:text-[#7d8b7a] dark:placeholder:text-[#6d7b6b] focus:outline-hidden focus:ring-1 focus:ring-[#8ba079] text-sm bg-[#ffffff] dark:bg-[#1a201a]"
            />
          </div>

          {/* Photo Upload */}
          <div>
            <label className="block text-[13px] font-medium text-[#576353] dark:text-[#9fae9d] mb-2">
              Optional photo (Max 5MB)
            </label>

            {photoPreview ? (
              <div className="relative inline-block border border-[#cad5c7] dark:border-[#262f24] rounded-lg overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoPreview}
                  alt="Complaint preview"
                  className="max-h-52 max-w-full object-cover rounded-lg"
                />
                <button
                  type="button"
                  onClick={removePhoto}
                  className="absolute top-2 right-2 p-1.5 bg-[#252923]/90 text-white rounded-full hover:bg-[#975d44] transition cursor-pointer"
                  title="Remove photo"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="border border-dashed border-[#cad5c7] dark:border-[#262f24] hover:border-[#8ba079] bg-[#f0f4f0] dark:bg-[#202720] rounded-lg p-6 flex flex-col items-center justify-center gap-2 cursor-pointer transition">
                <UploadCloud className="w-7 h-7 text-[#8ba079]" />
                <span className="text-sm font-medium text-[#252923] dark:text-[#e8ede9]">
                  Click to browse photo (JPG, PNG, WebP)
                </span>
                <span className="text-[13px] text-[#7d8b7a] dark:text-[#6d7b6b]">
                  Maximum file size: 5 MB
                </span>
                <input
                  id="complaint-photo-input"
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* Submit Button */}
          <div className="pt-3 border-t border-[#cad5c7] dark:border-[#262f24] flex items-center justify-end gap-3">
            <Link
              href="/complaints"
              className="px-3.5 py-2 text-sm font-medium text-[#576353] dark:text-[#9fae9d] hover:text-[#252923] dark:hover:text-[#e8ede9] transition"
            >
              Cancel
            </Link>

            <button
              id="submit-complaint-btn"
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#8ba079] hover:bg-[#718661] disabled:opacity-50 text-white dark:text-[#121611] font-medium rounded-[6px] transition text-sm cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {loading ? 'Submitting...' : 'Register complaint'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
