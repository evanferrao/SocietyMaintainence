'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Building2, PlusCircle, FileText, Bell, LayoutDashboard, LogOut, ShieldCheck, User as UserIcon, Menu, X } from 'lucide-react';
import { Role } from '@/lib/types';
import { ThemeToggle } from './ThemeToggle';

interface UserSession {
  id: string;
  name: string;
  email: string;
  role: Role;
}

interface NavbarProps {
  user: UserSession | null;
}

export function Navbar({ user }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } catch (err) {
      console.error('Logout error', err);
    } finally {
      setLoggingOut(false);
    }
  };

  const isAdmin = user?.role === Role.ADMIN;

  const residentNavLinks = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'My complaints', href: '/complaints', icon: FileText },
    { name: 'New complaint', href: '/complaints/new', icon: PlusCircle },
    { name: 'Notices', href: '/notices', icon: Bell },
  ];

  const adminNavLinks = [
    { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
    { name: 'Complaints', href: '/admin/complaints', icon: FileText },
    { name: 'Notices', href: '/admin/notices', icon: Bell },
  ];

  const navLinks = isAdmin ? adminNavLinks : residentNavLinks;

  return (
    <header className="bg-[#ffffff] dark:bg-[#1a201a] border-b border-[#cad5c7] dark:border-[#262f24] sticky top-0 z-40 transition-colors">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="flex justify-between items-center h-14">
          {/* Logo & Brand */}
          <div className="flex items-center gap-8">
            <Link
              href={user ? (isAdmin ? '/admin' : '/dashboard') : '/login'}
              className="flex items-center gap-2 text-base font-semibold text-[#252923] dark:text-[#e8ede9] hover:opacity-90 transition"
            >
              <Building2 className="w-5 h-5 text-[#8ba079]" />
              <span className="tracking-tight">
                Society<span className="text-[#975d44] dark:text-[#c4795c]">Track</span>
              </span>
            </Link>

            {/* Desktop Navigation Links */}
            {user && (
              <nav className="hidden md:flex items-center space-x-1.5">
                {navLinks.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-sm transition ${
                        isActive
                          ? 'text-[#252923] dark:text-[#e8ede9] font-semibold bg-[#e8ede9]/60 dark:bg-[#222a20]'
                          : 'text-[#576353] dark:text-[#9fae9d] font-medium hover:text-[#252923] dark:hover:text-[#e8ede9]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {item.name}
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>

          {/* Right Side: Theme Toggle, User Profile & Actions */}
          <div className="flex items-center gap-3">
            <ThemeToggle />

            {user ? (
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex flex-col items-end text-right">
                  <span className="text-sm font-semibold text-[#252923] dark:text-[#e8ede9] leading-tight">
                    {user.name}
                  </span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    {isAdmin ? (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-[4px] text-[11px] font-semibold uppercase tracking-wider bg-[#fbf0ec] dark:bg-[#302019] text-[#975d44] dark:text-[#c4795c]">
                        <ShieldCheck className="w-3 h-3" />
                        Admin
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-[4px] text-[11px] font-semibold uppercase tracking-wider bg-[#e4ebe1] dark:bg-[#222c21] text-[#576353] dark:text-[#9fae9d]">
                        <UserIcon className="w-3 h-3" />
                        Resident
                      </span>
                    )}
                    <span className="text-[13px] text-[#7d8b7a] dark:text-[#9fae9d]">{user.email}</span>
                  </div>
                </div>

                <button
                  id="logout-btn"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-[#576353] dark:text-[#9fae9d] hover:text-[#975d44] dark:hover:text-[#c4795c] rounded-[6px] border border-[#cad5c7] dark:border-[#262f24] transition cursor-pointer"
                  title="Logout"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{loggingOut ? '...' : 'Logout'}</span>
                </button>

                {/* Mobile Hamburger Toggle */}
                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="md:hidden p-1.5 rounded-[6px] text-[#576353] dark:text-[#9fae9d] hover:text-[#252923] dark:hover:text-[#e8ede9]"
                >
                  {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="px-3.5 py-1.5 text-sm font-medium text-[#576353] dark:text-[#9fae9d] hover:text-[#252923] dark:hover:text-[#e8ede9] transition"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="px-3.5 py-1.5 text-sm font-medium bg-[#8ba079] hover:bg-[#718661] text-white dark:text-[#121611] rounded-[6px] transition"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Dropdown Nav */}
        {user && mobileMenuOpen && (
          <div className="md:hidden border-t border-[#cad5c7] dark:border-[#262f24] py-2 space-y-1">
            <div className="px-3 py-1.5 bg-[#f0f4f0] dark:bg-[#232b23] rounded-[6px] mb-1.5">
              <p className="text-sm font-semibold text-[#252923] dark:text-[#e8ede9]">{user.name}</p>
              <p className="text-[13px] text-[#576353] dark:text-[#9fae9d]">{user.email} ({user.role})</p>
            </div>
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-[6px] text-sm ${
                    isActive
                      ? 'text-[#252923] dark:text-[#e8ede9] font-semibold bg-[#e8ede9]/60 dark:bg-[#232b23]'
                      : 'text-[#576353] dark:text-[#9fae9d] font-medium hover:text-[#252923] dark:hover:text-[#e8ede9]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.name}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </header>
  );
}
