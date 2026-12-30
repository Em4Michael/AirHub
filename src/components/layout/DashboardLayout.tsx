'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { PartnerEarnings } from '@/components/rater/PartnerEarnings';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { Footer } from './Footer';

interface DashboardLayoutProps {
  children: React.ReactNode; 
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const [collapsed,   setCollapsed]   = useState(false);
  const [mobileOpen,  setMobileOpen]  = useState(false);
  const pathname = usePathname();
  const { user } = useAuth();
  // Partners see their earnings at the top of their dashboard and their US Rater page.
  const showPartner = (pathname === '/dashboard/user' || pathname === '/dashboard/usrater') && !!(user as { partnerBadge?: boolean } | null)?.partnerBadge;

  return (
    <div
      className="min-h-screen transition-colors duration-300"
      style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
    >
      <Navbar
        onMobileMenuToggle={() => setMobileOpen((v) => !v)}
        mobileMenuOpen={mobileOpen}
      />

      <div className="flex">
        <Sidebar
          collapsed={collapsed}
          onCollapsedChange={setCollapsed}
          mobileOpen={mobileOpen}
          onMobileClose={() => setMobileOpen(false)}
        />

        <main
          className="flex-1 min-w-0 min-h-[calc(100vh-4rem)] flex flex-col"
          style={{ backgroundColor: 'var(--bg-primary)' }}
        >
          <div className="w-full px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
            {showPartner && <div className="mb-6"><PartnerEarnings /></div>}
            {children}
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
};