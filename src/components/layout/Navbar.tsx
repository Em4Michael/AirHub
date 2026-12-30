'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { LogOut, User, Menu, X, ChevronDown } from 'lucide-react';
import { ThemeToggleButton } from '@/components/ui/ThemeToggleButton';

/** Every project this person can open, in the same order as the sidebar. */
export function useProjectLinks() {
  const { user } = useAuth();
  if (!user) return [];

  const isAdmin = user.role === 'admin' || user.role === 'superadmin';
  const badges = user as { analystBadge?: boolean; transcriptionBadge?: boolean; usraterBadge?: boolean };

  return [
    { label: 'US Rater', base: '/dashboard/usrater', href: isAdmin ? '/dashboard/usrater/admin' : '/dashboard/usrater', show: isAdmin || !!badges.usraterBadge },
    { label: 'Multimango', base: isAdmin ? '/dashboard/admin' : '/dashboard/user', href: isAdmin ? '/dashboard/admin' : '/dashboard/user', show: true },
    { label: 'Data Analyst', base: '/dashboard/analyst', href: '/dashboard/analyst', show: isAdmin || !!badges.analystBadge },
    { label: 'Transcription', base: '/dashboard/transcription', href: '/dashboard/transcription/dashboard', show: isAdmin || !!badges.transcriptionBadge },
  ].filter((link) => link.show);
}

interface NavbarProps {
  onMobileMenuToggle: () => void;
  mobileMenuOpen:     boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ onMobileMenuToggle, mobileMenuOpen }) => {
  const { user, logout } = useAuth();

  const pathname = usePathname();
  const projects = useProjectLinks();
  const [projectsOpen, setProjectsOpen] = useState(false);
  const isCurrent = (base: string) => pathname === base || pathname.startsWith(`${base}/`);

  useEffect(() => setProjectsOpen(false), [pathname, mobileMenuOpen]);

  const roleName = user?.role === 'superadmin' ? 'Super admin' : user?.role === 'admin' ? 'Admin' : 'Member';

  return (
    // No backdrop blur here: it would trap the theme dialog inside the navbar.
    <nav className="shell sticky top-0 z-50 h-16 border-b" style={{ borderColor: 'var(--shell-border)' }}>
      <div className="flex h-full items-center justify-between gap-2 px-3 sm:px-5">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {user && (
            <button
              onClick={onMobileMenuToggle}
              className="shell-btn lg:hidden"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
          <Link href="/" className="flex items-center gap-2.5 flex-shrink-0">
            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-lg"
              style={{ backgroundColor: 'var(--accent-color)' }}
            >
              A
            </span>
            <span className="text-lg font-bold tracking-tight hidden sm:block" style={{ color: 'var(--shell-strong)' }}>
              AIRhub
            </span>
          </Link>
        </div>

        {user && (
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Wide screens: every project in a row */}
            <div className="hidden xl:flex items-center gap-1 mr-2">
              {projects.map((p) => (
                <Link key={p.label} href={p.href} className="shell-btn px-3" aria-current={isCurrent(p.base) ? 'page' : undefined}
                  style={isCurrent(p.base) ? { backgroundColor: 'var(--shell-hover)', color: 'var(--shell-strong)' } : undefined}>
                  {p.label}
                </Link>
              ))}
            </div>

            {/* Smaller screens: the same list under one button */}
            <div className="relative xl:hidden" onKeyDown={(e) => e.key === 'Escape' && setProjectsOpen(false)}>
              <button type="button" onClick={() => setProjectsOpen((v) => !v)} className="shell-btn px-3" aria-expanded={projectsOpen}>
                Projects
                <ChevronDown className={`w-4 h-4 transition-transform ${projectsOpen ? 'rotate-180' : ''}`} />
              </button>
              {projectsOpen && (
                <>
                  <div className="fixed inset-0 top-16" onClick={() => setProjectsOpen(false)} aria-hidden="true" />
                  <div className="shell absolute right-0 top-full mt-3 w-52 rounded-xl border p-2 shadow-xl" style={{ borderColor: 'var(--shell-border)' }}>
                    {projects.map((p) => (
                      <Link key={p.label} href={p.href} onClick={() => setProjectsOpen(false)} className="nav-link"
                        data-active={isCurrent(p.base)}>
                        {p.label}
                      </Link>
                    ))}
                  </div>
                </>
              )}
            </div>

            <ThemeToggleButton />

            <span className="mx-1 h-6 w-px hidden sm:block" style={{ backgroundColor: 'var(--shell-border)' }} />

            <div className="flex items-center gap-2.5">
              <span
                className="w-9 h-9 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0"
                style={{ backgroundColor: 'var(--shell-hover)' }}
              >
                {user.profilePhoto ? (
                  <img src={user.profilePhoto} alt={user.name} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-4 h-4" />
                )}
              </span>
              <div className="hidden md:block leading-tight">
                <p className="text-sm font-semibold max-w-[160px] truncate" style={{ color: 'var(--shell-strong)' }}>
                  {user.name}
                </p>
                <p className="text-xs" style={{ color: 'var(--shell-muted)' }}>{roleName}</p>
              </div>
            </div>

            <button onClick={logout} className="shell-btn" aria-label="Log out">
              <LogOut className="w-4 h-4" />
              <span className="hidden lg:inline">Log out</span>
            </button>
          </div>
        )}
      </div>
    </nav>
  );
};