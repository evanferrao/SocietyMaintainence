'use client';

import React, { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from './ThemeProvider';

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

export function ThemeToggle({ className = '', showLabel = false }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        className={`w-8 h-8 rounded-[6px] border border-[#cad5c7] dark:border-[#262f24] bg-[#f0f4f0] dark:bg-[#1a201a] ${className}`}
        aria-hidden="true"
      />
    );
  }

  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      id="theme-toggle-btn"
      onClick={toggleTheme}
      className={`inline-flex items-center gap-1.5 px-2 py-1.5 rounded-[6px] border border-[#cad5c7] dark:border-[#262f24] bg-[#ffffff] dark:bg-[#1a201a] hover:bg-[#f0f4f0] dark:hover:bg-[#202720] text-[#252923] dark:text-[#e8ede9] transition cursor-pointer ${className}`}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <div className="relative w-3.5 h-3.5 flex items-center justify-center">
        {isDark ? (
          <Moon className="w-3.5 h-3.5 text-[#8ba079]" />
        ) : (
          <Sun className="w-3.5 h-3.5 text-[#975d44]" />
        )}
      </div>
      {showLabel && (
        <span className="text-xs font-medium">
          {isDark ? 'Dark mode' : 'Light mode'}
        </span>
      )}
    </button>
  );
}
