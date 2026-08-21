'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { UserPlus, AlertCircle, Building2 } from 'lucide-react';

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to register');
      }

      router.push('/dashboard');
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-8">
      <div className="bg-[#ffffff] dark:bg-[#1a201a] p-6 sm:p-7 rounded-lg border border-[#cad5c7] dark:border-[#262f24]">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex p-2.5 bg-[#f0f4f0] dark:bg-[#202720] text-[#8ba079] rounded-[6px] mb-2.5 border border-[#cad5c7]/60 dark:border-[#262f24]">
            <Building2 className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-semibold text-[#252923] dark:text-[#e8ede9] tracking-tight">Resident registration</h1>
          <p className="text-sm text-[#576353] dark:text-[#9fae9d] mt-1">
            Create an account to submit and track maintenance requests
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3 rounded-[6px] bg-[#fbf0ec] dark:bg-[#302019] text-[#975d44] dark:text-[#c4795c] flex items-start gap-2.5 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-[13px] font-medium text-[#576353] dark:text-[#9fae9d] mb-1.5">
              Full name & flat number
            </label>
            <input
              id="register-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Alice Smith (Flat 301)"
              className="w-full px-3.5 py-2.5 rounded-[6px] border border-[#cad5c7] dark:border-[#262f24] text-[#252923] dark:text-[#e8ede9] placeholder:text-[#7d8b7a] dark:placeholder:text-[#6d7b6b] focus:outline-hidden focus:ring-1 focus:ring-[#8ba079] text-sm bg-[#ffffff] dark:bg-[#1a201a]"
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#576353] dark:text-[#9fae9d] mb-1.5">
              Email address
            </label>
            <input
              id="register-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. alice@example.com"
              className="w-full px-3.5 py-2.5 rounded-[6px] border border-[#cad5c7] dark:border-[#262f24] text-[#252923] dark:text-[#e8ede9] placeholder:text-[#7d8b7a] dark:placeholder:text-[#6d7b6b] focus:outline-hidden focus:ring-1 focus:ring-[#8ba079] text-sm bg-[#ffffff] dark:bg-[#1a201a]"
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#576353] dark:text-[#9fae9d] mb-1.5">
              Password (min 6 characters)
            </label>
            <input
              id="register-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-[6px] border border-[#cad5c7] dark:border-[#262f24] text-[#252923] dark:text-[#e8ede9] placeholder:text-[#7d8b7a] dark:placeholder:text-[#6d7b6b] focus:outline-hidden focus:ring-1 focus:ring-[#8ba079] text-sm bg-[#ffffff] dark:bg-[#1a201a]"
            />
          </div>

          <button
            id="register-submit-btn"
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-[#8ba079] hover:bg-[#718661] disabled:opacity-50 text-white dark:text-[#121611] font-medium rounded-[6px] transition flex items-center justify-center gap-2 text-sm mt-1 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            {loading ? 'Creating account...' : 'Register account'}
          </button>
        </form>

        {/* Footer */}
        <div className="mt-5 text-center text-sm text-[#576353] dark:text-[#9fae9d]">
          Already registered?{' '}
          <Link href="/login" className="font-medium text-[#8ba079] hover:underline">
            Sign in here
          </Link>
        </div>
      </div>
    </div>
  );
}
