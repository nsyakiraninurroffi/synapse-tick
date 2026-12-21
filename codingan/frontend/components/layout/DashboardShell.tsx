'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LucideIcon, Menu, X, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import Badge from '@/components/ui/Badge';

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string | number;
}

export interface DashboardShellProps {
  title: string;
  subtitle?: string;
  roleBadge?: string;
  navItems?: DashboardNavItem[];
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardShell({
  title,
  subtitle,
  roleBadge,
  navItems,
  actions,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen pt-24 sm:pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* ── Top Header Section ── */}
        <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5 flex-wrap">
              {roleBadge && (
                <Badge variant="accent" size="sm" dot>
                  {roleBadge}
                </Badge>
              )}
              <span className="text-xs text-[var(--text-3)] flex items-center gap-1">
                <span>Dashboard</span>
                <ChevronRight className="w-3 h-3" />
                <span className="text-[var(--text-2)] font-medium">{title}</span>
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-1)]">
              {title}
            </h1>
            {subtitle && (
              <p className="text-sm text-[var(--text-2)] mt-1 max-w-2xl leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>

          {/* Actions & Mobile Menu Toggle */}
          <div className="flex items-center gap-3 shrink-0">
            {actions && <div className="flex items-center gap-2.5 flex-wrap">{actions}</div>}

            {navItems && navItems.length > 0 && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden w-10 h-10 rounded-xl flex items-center justify-center bg-[var(--glass-bg)] border border-[var(--glass-border)] text-[var(--text-1)]"
                aria-label="Toggle Dashboard Menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            )}
          </div>
        </div>

        {/* ── Content Layout ── */}
        <div className={cn(navItems && navItems.length > 0 ? 'grid grid-cols-1 lg:grid-cols-12 gap-8' : '')}>
          {/* Desktop & Mobile Sidebar Navigation */}
          {navItems && navItems.length > 0 && (
            <>
              {/* Desktop Sidebar */}
              <aside className="hidden lg:block lg:col-span-3">
                <div className="sticky top-28 p-3 rounded-2xl bg-[var(--glass-bg)] border border-[var(--glass-border)] backdrop-blur-xl shadow-[var(--shadow-sm)] space-y-1">
                  <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-3)]">
                    Menu Navigasi
                  </div>
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          'flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
                          isActive
                            ? 'bg-[var(--accent-soft)] text-[#3CD7F0] font-semibold border border-[var(--accent-border)]'
                            : 'text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--glass-bg-hov)]'
                        )}
                      >
                        <div className="flex items-center gap-2.5">
                          <Icon className={cn('w-4 h-4', isActive ? 'text-[#3CD7F0]' : 'text-[var(--text-3)]')} />
                          <span>{item.label}</span>
                        </div>
                        {item.badge !== undefined && (
                          <span
                            className={cn(
                              'text-xs px-2 py-0.5 rounded-full font-bold',
                              isActive
                                ? 'bg-[#3CD7F0] text-[#03141A]'
                                : 'bg-[var(--glass-border)] text-[var(--text-2)]'
                            )}
                          >
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </aside>

              {/* Mobile Drawer */}
              <AnimatePresence>
                {mobileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="lg:hidden mb-6 overflow-hidden"
                  >
                    <div className="p-3 rounded-2xl bg-[var(--glass-bg)] border border-[var(--glass-border)] backdrop-blur-xl space-y-1">
                      {navItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = pathname === item.href;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileMenuOpen(false)}
                            className={cn(
                              'flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all',
                              isActive
                                ? 'bg-[var(--accent-soft)] text-[#3CD7F0] font-semibold'
                                : 'text-[var(--text-2)] hover:text-[var(--text-1)]'
                            )}
                          >
                            <div className="flex items-center gap-2.5">
                              <Icon className="w-4 h-4" />
                              <span>{item.label}</span>
                            </div>
                            {item.badge !== undefined && (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--glass-border)] text-[var(--text-2)]">
                                {item.badge}
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}

          {/* Main Content Area */}
          <main className={cn(navItems && navItems.length > 0 ? 'lg:col-span-9' : 'w-full')}>
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

export default DashboardShell;
