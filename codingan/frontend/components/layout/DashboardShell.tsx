'use client';

import HandNote from '@/components/ui/HandNote';
import React, { useEffect, useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LucideIcon, Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string | number;
}

export interface DashboardShellProps {
  title: string;
  subtitle?: string;
  /** Tidak lagi ditampilkan; dipertahankan agar pemanggil lama tetap valid. */
  roleBadge?: string;
  navItems?: DashboardNavItem[];
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardShell({
  title,
  subtitle,
  navItems,
  actions,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const name = useAuthStore((s) => s.user?.nama);
  // Dihitung setelah mount supaya jam server dan browser tidak bentrok.
  const [greeting, setGreeting] = useState('');
  useEffect(() => {
    if (!name) return;
    const h = new Date().getHours();
    const part = h < 11 ? 'pagi' : h < 15 ? 'siang' : h < 18 ? 'sore' : 'malam';
    setGreeting(`Selamat ${part}, ${name.split(' ')[0]}. Semoga acaranya ramai!`);
  }, [name]);

  return (
    <div className="min-h-screen px-4 pb-20 pt-28 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Judul halaman: besar, rata kiri, tanpa lencana atau remah roti */}
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-4xl sm:text-5xl">{title}</h1>
            {subtitle && (
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--text-2)]">{subtitle}</p>
            )}
            {greeting && <HandNote className="mt-3">{greeting}</HandNote>}
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
            {navItems && navItems.length > 0 && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="btn-secondary flex h-10 w-10 items-center justify-center !p-0 lg:hidden"
                aria-label="Buka menu dashboard"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            )}
          </div>
        </div>

        <div className={cn(navItems && navItems.length > 0 ? 'grid grid-cols-1 gap-10 lg:grid-cols-12' : '')}>
          {navItems && navItems.length > 0 && (
            <>
              {/* Menu samping: daftar biasa dengan garis penanda di kiri */}
              <aside className="hidden lg:col-span-3 lg:block">
                <nav className="sticky top-24 border-l" style={{ borderColor: 'var(--divider)' }}>
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    // Yang menyala hanya menu dengan alamat paling cocok, bukan juga induknya.
                    const matches = (href: string) => pathname === href || pathname.startsWith(href + '/');
                    const isActive = matches(item.href) && !navItems.some((o) => o.href.length > item.href.length && matches(o.href));
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          '-ml-px flex items-center justify-between gap-3 border-l-2 py-2.5 pl-4 pr-2 text-sm transition-colors',
                          isActive
                            ? 'border-[var(--brand-primary)] font-semibold text-[var(--text-1)]'
                            : 'border-transparent text-[var(--text-2)] hover:text-[var(--text-1)]'
                        )}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 text-[var(--text-3)]" />
                          {item.label}
                        </span>
                        {item.badge !== undefined && (
                          <span className="text-xs text-[var(--text-3)]">{item.badge}</span>
                        )}
                      </Link>
                    );
                  })}
                </nav>
              </aside>

              <AnimatePresence>
                {mobileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="mb-6 overflow-hidden lg:hidden"
                  >
                    <nav className="border-y" style={{ borderColor: 'var(--divider)' }}>
                      {navItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = pathname === item.href;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMobileMenuOpen(false)}
                            className={cn(
                              'flex items-center justify-between py-3 text-sm',
                              isActive ? 'font-semibold text-[var(--brand-primary)]' : 'text-[var(--text-2)]'
                            )}
                          >
                            <span className="flex items-center gap-2.5">
                              <Icon className="h-4 w-4" />
                              {item.label}
                            </span>
                            {item.badge !== undefined && <span className="text-xs text-[var(--text-3)]">{item.badge}</span>}
                          </Link>
                        );
                      })}
                    </nav>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}

          <main className={cn(navItems && navItems.length > 0 ? 'lg:col-span-9' : 'w-full')}>
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

export default DashboardShell;
