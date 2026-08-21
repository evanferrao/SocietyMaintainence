'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Building2, LogIn, AlertCircle, Sparkles, RefreshCw, CheckCircle2 } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [seedMsg, setSeedMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to sign in');
      }

      if (data.user.role === 'ADMIN') {
        router.push('/admin');
      } else {
        router.push('/dashboard');
      }
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const fillCredentials = (role: 'ADMIN' | 'RESIDENT') => {
    setError('');
    setSeedMsg('');
    if (role === 'ADMIN') {
      setEmail('admin@example.com');
      setPassword('admin123');
    } else {
      setEmail('resident@example.com');
      setPassword('resident123');
    }
  };

  const handleSeedData = async () => {
    setError('');
    setSeedMsg('');
    setIsSeeding(true);

    try {
      const res = await fetch('/api/seed', {
        method: 'POST',
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to seed demo database');
      }

      setSeedMsg('Demo database reset & seeded with 15 residents, 7 notices, and 9 complaints.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to seed database');
    } finally {
      setIsSeeding(false);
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
          <h1 className="text-2xl font-semibold text-[#252923] dark:text-[#e8ede9] tracking-tight">Sign in to SocietyTrack</h1>
          <p className="text-sm text-[#576353] dark:text-[#9fae9d] mt-1">
            Access your society maintenance portal
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-5 p-3 rounded-[6px] bg-[#fbf0ec] dark:bg-[#302019] text-[#975d44] dark:text-[#c4795c] flex items-start gap-2.5 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Seed Success Alert */}
        {seedMsg && (
          <div className="mb-5 p-3 rounded-[6px] bg-[#f0f4f0] dark:bg-[#202720] text-[#252923] dark:text-[#e8ede9] flex items-start gap-2.5 text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#8ba079]" />
            <span>{seedMsg}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-[13px] font-medium text-[#576353] dark:text-[#9fae9d] mb-1.5">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. resident@example.com"
              className="w-full px-3.5 py-2.5 rounded-[6px] border border-[#cad5c7] dark:border-[#262f24] text-[#252923] dark:text-[#e8ede9] placeholder:text-[#7d8b7a] dark:placeholder:text-[#6d7b6b] focus:outline-hidden focus:ring-1 focus:ring-[#8ba079] text-sm bg-[#ffffff] dark:bg-[#1a201a]"
            />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-[#576353] dark:text-[#9fae9d] mb-1.5">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-[6px] border border-[#cad5c7] dark:border-[#262f24] text-[#252923] dark:text-[#e8ede9] placeholder:text-[#7d8b7a] dark:placeholder:text-[#6d7b6b] focus:outline-hidden focus:ring-1 focus:ring-[#8ba079] text-sm bg-[#ffffff] dark:bg-[#1a201a]"
            />
          </div>

          <button
            id="login-submit-btn"
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-[#8ba079] hover:bg-[#718661] disabled:opacity-50 text-white dark:text-[#121611] font-medium rounded-[6px] transition flex items-center justify-center gap-2 text-sm mt-1 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        {/* Footer */}
        <div className="mt-5 text-center text-sm text-[#576353] dark:text-[#9fae9d]">
          Don&apos;t have an account?{' '}
          <Link href="/register" className="font-medium text-[#8ba079] hover:underline">
            Register as resident
          </Link>
        </div>

        {/* Quick Demo Credentials & Seeder */}
        <div className="mt-6 pt-5 border-t border-[#cad5c7]/60 dark:border-[#262f24]">
          <div className="flex items-center justify-between text-[13px] font-medium text-[#7d8b7a] dark:text-[#9fae9d] mb-2.5">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#975d44] dark:text-[#c4795c]" />
              Quick demo controls
            </div>
            {isSeeding && <span className="text-[12px] text-[#8ba079] animate-pulse font-medium">Seeding database...</span>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              id="login-fill-admin-btn"
              onClick={() => fillCredentials('ADMIN')}
              className="py-1.5 px-2 bg-[#fbf0ec] dark:bg-[#302019] hover:bg-[#fae4db] dark:hover:bg-[#3d271f] text-[#975d44] dark:text-[#c4795c] border border-[#ebd5cc] dark:border-[#4d3326] rounded-[6px] text-xs font-medium transition text-center cursor-pointer"
            >
              Fill admin
            </button>
            <button
              type="button"
              id="login-fill-resident-btn"
              onClick={() => fillCredentials('RESIDENT')}
              className="py-1.5 px-2 bg-[#f0f4f0] dark:bg-[#202720] hover:bg-[#e4ece3] dark:hover:bg-[#2a3229] text-[#576353] dark:text-[#9fae9d] border border-[#cad5c7] dark:border-[#262f24] rounded-[6px] text-xs font-medium transition text-center cursor-pointer"
            >
              Fill resident
            </button>
            <button
              type="button"
              id="login-seed-data-btn"
              onClick={handleSeedData}
              disabled={isSeeding}
              className="py-1.5 px-2 bg-[#f0f4f0] dark:bg-[#202720] hover:bg-[#e4ece3] dark:hover:bg-[#2a3229] disabled:opacity-50 text-[#576353] dark:text-[#9fae9d] border border-[#cad5c7] dark:border-[#262f24] rounded-[6px] text-xs font-medium transition flex items-center justify-center gap-1 text-center cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${isSeeding ? 'animate-spin' : ''}`} />
              {isSeeding ? 'Seeding...' : 'Seed data'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
