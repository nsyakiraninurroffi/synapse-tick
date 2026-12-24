'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { getDashboardRoute, getRoleLabel } from '@/lib/utils/roles';
import {
  Ticket, Menu, X, LogOut, LayoutDashboard,
  CreditCard, Zap, ChevronDown, Bell, Home, CalendarDays,
  Store
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import NotificationCenter from '@/components/layout/NotificationCenter';
import { Logo } from '@/components/ui/Logo';
import ThemeToggle from '@/components/ui/ThemeToggle';
import clsx from 'clsx';
import { staffNavItems } from '@/components/scanner/staffNav';
import { toast } from 'sonner';

/* ── Nav links ── */
const navLinks = [
  { href: '/', label: 'Beranda', icon: Home },
  { href: '/events', label: 'Event', icon: CalendarDays },
  { href: '/my-tickets', label: 'Tiket Saya', icon: Ticket, requireAuth: true, roles: ['pengunjung'] },
  { href: '/wallet', label: 'E-Wallet', icon: CreditCard, requireAuth: true, roles: ['pengunjung'] },
];

function getRoleDashboardItems(role: string) {
  switch (role) {
    case 'superadmin':
      return [
        { href: '/dashboard/admin', label: 'Super Admin Governance', icon: LayoutDashboard, color: 'text-accent-ink' },
        { href: '/dashboard/organizer', label: 'Overview Organizer', icon: CalendarDays, color: 'text-accent-ink' },
      ];
    case 'organizer':
      return [
        { href: '/dashboard/organizer', label: 'Dashboard Organizer', icon: LayoutDashboard, color: 'text-accent-ink' },
        { href: '/events/create', label: 'Buat Event', icon: CalendarDays, color: 'text-emerald-700 dark:text-emerald-400' },
      ];
    case 'staff':
      return []; // menunya sudah ada di tautan utama
    case 'vendor':
      return [{ href: '/dashboard/vendor', label: 'Dashboard Vendor', icon: Store, color: 'text-accent-ink' }];
    default:
      return [
        { href: '/dashboard/pengunjung', label: 'Dashboard Pengunjung', icon: LayoutDashboard, color: 'text-accent-ink' },
        { href: '/my-tickets', label: 'Tiket Saya', icon: Ticket, color: 'text-emerald-700 dark:text-emerald-400' },
        { href: '/wallet', label: 'E-Wallet', icon: CreditCard, color: 'text-amber-700 dark:text-amber-400' },
      ];
  }
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, user, logout, loadFromStorage } = useAuthStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  useEffect(() => { setMounted(true); loadFromStorage(); }, [loadFromStorage]);

  useEffect(() => { setMobileOpen(false); setUserMenuOpen(false); }, [pathname]);

  // Lock body scroll when mobile menu open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const handleLogout = () => {
    logout();
    toast.success('Berhasil logout. Sampai jumpa!');
    router.push('/');
  };

  const isAuth = mounted && isAuthenticated;
  const currentUser = mounted ? user : null;

  // Petugas gate hanya butuh halaman gerbang, bukan katalog atau tiket.
  const isStaff = currentUser?.role === 'staff';
  const homeHref = isStaff ? '/dashboard/staff' : '/';
  const filteredLinks = isStaff ? staffNavItems : navLinks.filter(l => {
    if (l.requireAuth && !isAuth) return false;
    if (l.roles && currentUser?.role && !l.roles.includes(currentUser.role)) return false;
    return true;
  });

  const userInitial = currentUser?.nama?.charAt(0).toUpperCase() || 'U';
  const dashboardItems = currentUser?.role ? getRoleDashboardItems(currentUser.role) : [];

  return (
    <>
      {/* ── Navbar: bilah solid penuh lebar ── */}
      <header className="fixed top-0 left-0 right-0 z-50 border-b" style={{ background: 'var(--navbar-bg)', borderColor: 'var(--navbar-border)', backdropFilter: 'blur(14px) saturate(130%)', WebkitBackdropFilter: 'blur(14px) saturate(130%)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex items-center justify-between h-16">
            {/* ─── Logo ─── */}
            <Logo size="md" href={homeHref} />

            {/* ─── Tautan desktop ─── */}
            <div className="hidden md:flex items-center gap-7 h-full">
              {filteredLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link key={link.href} href={link.href}
                    className={clsx(
                      'relative flex h-full items-center text-sm font-medium transition-colors',
                      isActive ? 'text-[var(--text-1)]' : 'text-[var(--text-2)] hover:text-[var(--text-1)]',
                    )}
                  >
                    {link.label}
                    {isActive && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[var(--brand-primary)]" />}
                  </Link>
                );
              })}

              {isAuth && currentUser?.role && currentUser.role !== 'pengunjung' && !isStaff && (
                <Link
                  href={getDashboardRoute(currentUser.role)}
                  className={clsx(
                    'relative flex h-full items-center text-sm font-medium transition-colors',
                    pathname.startsWith('/dashboard') ? 'text-[var(--text-1)]' : 'text-[var(--text-2)] hover:text-[var(--text-1)]',
                  )}
                >
                  Dashboard
                  {pathname.startsWith('/dashboard') && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[var(--brand-primary)]" />}
                </Link>
              )}
            </div>

            {/* ─── Right Side ─── */}
            <div className="hidden md:flex items-center gap-1.5">
              <ThemeToggle />
              {isAuth && <NotificationCenter />}

              {/* Auth: User Menu or Login/Register */}
              {isAuth ? (
                <div className="relative ml-1">
                  <button
                    id="user-menu-btn"
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className={clsx(
                      'flex items-center gap-2.5 pl-1.5 pr-2.5 py-1.5 rounded-md transition-colors border',
                      userMenuOpen
                        ? 'bg-[var(--glass-bg)] border-[var(--glass-border)]'
                        : 'border-transparent hover:bg-[var(--glass-bg)] hover:border-[var(--glass-border)]',
                    )}
                  >
                    <div className="w-7 h-7 rounded flex items-center justify-center text-[#1a0804] text-xs font-bold"
                      style={{ background: 'var(--brand-primary)' }}>
                      {userInitial}
                    </div>
                    <div className="text-left leading-none">
                      <p className="text-xs font-semibold text-[var(--text-1)]">{currentUser?.nama?.split(' ')[0]}</p>
                      <p className="text-[10px] capitalize mt-0.5 text-[var(--text-3)]">{currentUser?.role ? getRoleLabel(currentUser.role) : ''}</p>
                    </div>
                    <ChevronDown className={clsx('w-3.5 h-3.5 text-[var(--text-3)] transition-transform duration-200', userMenuOpen && 'rotate-180')} />
                  </button>

                  {/* User Dropdown */}
                  <AnimatePresence>
                    {userMenuOpen && (
                      <>
                        <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />
                        <motion.div
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.12 }}
                          className="absolute right-0 top-full mt-2 w-56 z-50 rounded-2xl p-1.5"
                          style={{
                            background: 'var(--sheet-bg)',
                backdropFilter: 'blur(18px)',
                            border: '1px solid var(--glass-border)',
                            boxShadow: 'var(--shadow-sheet)',
                          }}
                        >
                          {/* User info */}
                          <div className="px-3 py-2.5 mb-1 border-b" style={{ borderColor: 'var(--divider)' }}>
                            <p className="text-sm font-semibold truncate text-[var(--text-1)]">{currentUser?.nama}</p>
                            <p className="text-xs truncate text-[var(--text-3)]">{currentUser?.email}</p>
                          </div>

                          {/* Dashboard items */}
                          {dashboardItems.map((item) => (
                            <Link key={item.href} href={item.href} onClick={() => setUserMenuOpen(false)}
                              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-all duration-150 text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--glass-bg)]"
                            >
                              <item.icon className={`w-4 h-4 ${item.color}`} />
                              {item.label}
                            </Link>
                          ))}

                          {currentUser?.role === 'pengunjung' && (
                            <>
                              <Link href="/my-tickets" onClick={() => setUserMenuOpen(false)}
                                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-all duration-150 text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--glass-bg)]">
                                <Ticket className="w-4 h-4 text-emerald-700 dark:text-emerald-400" /> Tiket Saya
                              </Link>
                              <Link href="/wallet" onClick={() => setUserMenuOpen(false)}
                                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-all duration-150 text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--glass-bg)]">
                                <CreditCard className="w-4 h-4 text-amber-700 dark:text-amber-400" /> E-Wallet
                              </Link>
                            </>
                          )}

                          <div className="my-1 border-t" style={{ borderColor: 'var(--divider)' }} />

                          <button
                            onClick={() => { setUserMenuOpen(false); handleLogout(); }}
                            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-all duration-150 text-rose-700 dark:text-rose-400 hover:bg-[var(--state-danger-bg)]"
                          >
                            <LogOut className="w-4 h-4" /> Keluar
                          </button>
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="flex items-center gap-2 ml-1">
                  <Link href="/login"
                    className="px-3.5 py-2 rounded-xl text-[13px] font-medium transition-all duration-200 text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--glass-bg)]">
                    Masuk
                  </Link>
                  <Link href="/register" className="btn-primary btn-sm">
                    Daftar
                  </Link>
                </div>
              )}
            </div>

            {/* ─── Mobile ─── */}
            <div className="flex items-center gap-1 md:hidden">
            <ThemeToggle />
            <button
              className="w-10 h-10 flex items-center justify-center rounded-xl transition-colors text-[var(--text-1)] hover:bg-[var(--glass-bg)]"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={mobileOpen ? 'close' : 'open'}
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.15 }}
                >
                  {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </motion.div>
              </AnimatePresence>
            </button>
            </div>
          </nav>
        </div>
      </header>

      {/* ── Mobile Full-Screen Menu ── */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 md:hidden"
              style={{ background: 'rgba(0,0,0,0.5)' }}
              onClick={() => setMobileOpen(false)}
            />

            {/* Side Sheet */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed top-0 right-0 bottom-0 z-50 w-[85vw] max-w-[320px] md:hidden flex flex-col"
              style={{
                background: 'var(--sheet-bg)',
                backdropFilter: 'blur(18px)',
                borderLeft: '1px solid var(--glass-border)',
                boxShadow: 'var(--shadow-sheet)',
              }}
            >
              {/* Header */}
              <div className="flex items-center justify-between p-5 border-b" style={{ borderColor: 'var(--divider)' }}>
                <div onClick={() => setMobileOpen(false)}>
                  <Logo size="sm" href={homeHref} />
                </div>
                <button
                  onClick={() => setMobileOpen(false)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors text-[var(--text-3)] hover:text-[var(--text-1)] hover:bg-[var(--glass-bg)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* User Card */}
              {isAuth && currentUser && (
                <div className="p-4 m-4 mb-0 rounded-2xl"
                  style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)' }}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-[#1a0804] font-bold"
                      style={{ background: 'var(--brand-gradient)' }}>
                      {userInitial}
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-[var(--text-1)]">{currentUser.nama}</p>
                      <p className="text-xs text-[var(--text-3)]">{currentUser.role ? getRoleLabel(currentUser.role) : ''}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Nav Links */}
              <nav className="flex-1 overflow-y-auto p-4 space-y-1">
                {filteredLinks.map((link, i) => {
                  const Icon = link.icon;
                  const isActive = pathname === link.href;
                  return (
                    <motion.div
                      key={link.href}
                      initial={{ opacity: 0, x: 16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05, duration: 0.3 }}
                    >
                      <Link href={link.href} onClick={() => setMobileOpen(false)}
                        className={clsx(
                          'flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-150 border',
                          isActive
                            ? 'text-[var(--accent-text)] bg-[var(--accent-soft)] border-[var(--accent-border)]'
                            : 'text-[var(--text-2)] border-transparent hover:bg-[var(--glass-bg)] hover:text-[var(--text-1)]',
                        )}
                      >
                        <Icon className="w-4 h-4" />
                        {link.label}
                      </Link>
                    </motion.div>
                  );
                })}

                {isAuth && dashboardItems.length > 0 && (
                  <>
                    <div className="pt-3 pb-1 px-4">
                      <p className="text-[10px] font-semibold text-[var(--text-3)]">Dashboard</p>
                    </div>
                    {dashboardItems.map((item, i) => (
                      <motion.div
                        key={item.href}
                        initial={{ opacity: 0, x: 16 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: (filteredLinks.length + i) * 0.05, duration: 0.3 }}
                      >
                        <Link href={item.href} onClick={() => setMobileOpen(false)}
                          className={clsx(
                            'flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-150',
                            pathname === item.href
                              ? 'text-[var(--accent-text)] bg-[var(--accent-soft)]'
                              : 'text-[var(--text-2)] hover:bg-[var(--glass-bg)] hover:text-[var(--text-1)]',
                          )}
                        >
                          <item.icon className={`w-4 h-4 ${item.color}`} />
                          {item.label}
                        </Link>
                      </motion.div>
                    ))}
                  </>
                )}
              </nav>

              {/* Bottom Actions */}
              <div className="p-4 space-y-2 border-t" style={{ borderColor: 'var(--divider)' }}>
                {isAuth ? (
                  <button
                    onClick={() => { setMobileOpen(false); handleLogout(); }}
                    className="flex items-center gap-3 w-full px-4 py-2.5 rounded-xl text-sm transition-all duration-150 text-rose-700 dark:text-rose-400 hover:bg-[var(--state-danger-bg)]"
                  >
                    <LogOut className="w-4 h-4" /> Keluar
                  </button>
                ) : (
                  <div className="flex flex-col gap-2">
                    <Link href="/login" onClick={() => setMobileOpen(false)} className="btn-glass w-full justify-center">Masuk</Link>
                    <Link href="/register" onClick={() => setMobileOpen(false)} className="btn-primary w-full justify-center">
                      <Zap className="w-4 h-4" /> Daftar
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
