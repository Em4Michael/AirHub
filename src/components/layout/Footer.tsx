'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useProjectLinks } from './Navbar';

export const Footer: React.FC = () => {
  const { user } = useAuth();
  const projects = useProjectLinks();
  if (!user) return null;

  const isAdmin = user.role === 'admin' || user.role === 'superadmin';
  const account = isAdmin
    ? [
        { label: 'Dashboard', href: '/dashboard/admin' },
        { label: 'Users', href: user.role === 'superadmin' ? '/dashboard/superadmin/users' : '/dashboard/admin/users' },
        { label: 'Pending approvals', href: '/dashboard/admin/pending' },
      ]
    : [
        { label: 'Dashboard', href: '/dashboard/user' },
        { label: 'Earnings', href: '/dashboard/user/bank' },
      ];

  const columns = [
    { title: 'Account', links: account },
    { title: 'Projects', links: projects },
  ].filter((c) => c.links.length);

  return (
    <footer className="shell mt-auto px-5 sm:px-8 pt-10 pb-6">
      <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-[2fr_1fr_1fr]">
        <div className="col-span-2 md:col-span-1">
          <div className="flex items-center gap-2.5">
            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-lg"
              style={{ backgroundColor: 'var(--accent-color)' }}
            >
              A
            </span>
            <span className="text-lg font-bold tracking-tight" style={{ color: 'var(--shell-strong)' }}>AIRhub</span>
          </div>
          <p className="mt-3 max-w-xs text-sm leading-relaxed">
            Workforce management for remote teams. Track your hours, quality and pay in one place.
          </p>
        </div>

        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <p className="text-sm font-semibold" style={{ color: 'var(--shell-strong)' }}>{column.title}</p>
            <ul className="mt-3 space-y-2.5 text-sm">
              {column.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="transition-colors hover:text-white">{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div
        className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t pt-5 text-xs"
        style={{ borderColor: 'var(--shell-border)', color: 'var(--shell-muted)' }}
      >
        <span>© {new Date().getFullYear()} AIRhub. All rights reserved.</span>
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="hover:text-white">
          Back to top
        </button>
      </div>
    </footer>
  );
};