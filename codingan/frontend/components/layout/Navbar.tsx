'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';
import { useAuthStore } from '@/store/authStore';
import { getDashboardRoute, getRoleLabel } from '@/lib/utils/roles';
import {
  Ticket, Sun, Moon, Menu, X, LogOut, LayoutDashboard,
  CreditCard, Zap, ChevronDown, Bell, Home, CalendarDays,
  Store, ScanLine
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import NotificationCenter from '@/components/layout/NotificationCenter';
import clsx from 'clsx';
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
        { href: '/dashboard/admin', label: 'Super Admin Governance', icon: LayoutDashboard, color: 'text-purple-500' },
        { href: '/dashboard/organizer', label: 'Overview Organizer', icon: CalendarDays, color: 'text-indigo-400' },
      ];
    case 'organizer':
      return [
        { href: '/dashboard/organizer', label: 'Dashboard Organizer', icon: LayoutDashboard, color: 'text-indigo-400' },
        { href: '/events/create', label: 'Buat Event', icon: CalendarDays, color: 'text-emerald-500' },
      ];
    case 'staff':
      return [{ href: '/dashboard/staff', label: 'Gate Scanner', icon: ScanLine, color: 'text-amber-500' }];
    case 'vendor':
      return [{ href: '/dashboard/vendor', label: 'Dashboard Vendor', icon: Store, color: 'text-indigo-400' }];
    default:
      return [
        { href: '/dashboard/pengunjung', label: 'Dashboard Pengunjung', icon: LayoutDashboard, color: 'text-indigo-400' },
        { href: '/my-tickets', label: 'Tiket Saya', icon: Ticket, color: 'text-emerald-500' },
        { href: '/wallet', label: 'E-Wallet', icon: CreditCard, color: 'text-amber-500' },
      ];
  }
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { isAuthenticated, user, logout, loadFromStorage } = useAuthStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  useEffect(() => { setMounted(true); loadFromStorage(); }, [loadFromStorage]);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 16);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  useEffect(() => { setMobileOpen(false); setUserMenuOpen(false); }, [pathname]);

  // Lock body scroll when mobile menu open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const handleLogout = () => {
    logout();
    toast.success('Berhasil logout. Sampai jumpa! 👋');
    router.push('/');
  };

  const filteredLinks = navLinks.filter(l => {
    if (l.requireAuth && !isAuthenticated) return false;
    if (l.roles && user?.role && !l.roles.includes(user.role)) return false;
    return true;
  });

  const userInitial = user?.nama?.charAt(0).toUpperCase() || 'U';
  const dashboardItems = user?.role ? getRoleDashboardItems(user.role) : [];

  return (
    <>
      {/* ── Floating Glass Navbar ── */}
      <header className={clsx(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-350 ease-apple-spring',
        scrolled ? 'py-2' : 'py-3',
      )}>
        <div className={clsx(
          'max-w-6xl mx-auto px-4 sm:px-6 transition-all duration-350',
          scrolled ? 'lg:px-4' : 'lg:px-6',
        )}>
          <nav
            className={clsx(
              'flex items-center justify-between h-14 px-5 rounded-2xl transition-all duration-350',
              !scrolled && 'bg-transparent',
            )}
            style={scrolled ? {
              background: 'var(--navbar-bg)',
              backdropFilter: 'blur(24px) saturate(190%)',
              WebkitBackdropFilter: 'blur(24px) saturate(190%)',
              border: '1px solid var(--navbar-border)',
              boxShadow: 'var(--shadow-md)',
            } : undefined}
          >
            {/* ─── Logo ─── */}
            <Link href="/" className="flex items-center gap-2.5 group shrink-0">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-200 group-hover:scale-105 group-hover:shadow-[var(--shadow-glow)]"
                style={{ background: 'var(--brand-gradient)' }}>
                <Ticket className="w-4 h-4 text-white" strokeWidth={2.5} />
              </div>
              <span className="text-base font-bold tracking-tight text-[var(--text-1)]">
                Synapse<span className="text-brand-500">Tick</span>
              </span>
            </Link>

            {/* ─── Desktop Nav Links ─── */}
            <div className="hidden md:flex items-center gap-0.5">
              {filteredLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <Link key={link.href} href={link.href}
                    className={clsx(
                      'relative px-3.5 py-2 rounded-xl text-[13px] font-medium transition-all duration-200',
                      isActive
                        ? 'text-[var(--text-1)]'
                        : 'text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--glass-bg)]',
                    )}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="nav-active"
                        className="absolute inset-0 rounded-xl"
                        style={{ background: 'var(--accent-soft)', border: '1px solid var(--accent-border)' }}
                        transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                      />
                    )}
                    <span className="relative z-10">{link.label}</span>
                  </Link>
                );
              })}

              {isAuthenticated && user?.role && user.role !== 'pengunjung' && (
                <Link
                  href={getDashboardRoute(user.role)}
                  className={clsx(
                    'relative px-3.5 py-2 rounded-xl text-[13px] font-medium transition-all duration-200',
                    pathname.startsWith('/dashboard')
                      ? 'text-[var(--text-1)] bg-[var(--accent-soft)] border border-[var(--accent-border)]'
                      : 'text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--glass-bg)]',
                  )}
                >
                  Dashboard
                </Link>
              )}
            </div>

            {/* ─── Right Side ─── */}
            <div className="hidden md:flex items-center gap-1.5">
              {/* Theme Toggle */}
              {mounted && (
                <button
                  id="theme-toggle"
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  className="w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--glass-bg)]"
                  title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={theme}
                      initial={{ scale: 0.6, rotate: -30, opacity: 0 }}
                      animate={{ scale: 1, rotate: 0, opacity: 1 }}
                      exit={{ scale: 0.6, rotate: 30, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                    </motion.div>
                  </AnimatePresence>
                </button>
              )}

              {isAuthenticated && <NotificationCenter />}

              {/* Auth: User Menu or Login/Register */}
              {isAuthenticated ? (
                <div className="relative ml-1">
                  <button
                    id="user-menu-btn"
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className={clsx(
                      'flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl transition-all duration-200 border',
                      userMenuOpen
                        ? 'bg-[var(--glass-bg)] border-[var(--glass-border)]'
                        : 'border-transparent hover:bg-[var(--glass-bg)] hover:border-[var(--glass-border)]',
                    )}
                  >
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold"
                      style={{ background: 'var(--brand-gradient)' }}>
                      {userInitial}
                    </div>
                    <div className="text-left leading-none">
                      <p className="text-xs font-semibold text-[var(--text-1)]">{user?.nama?.split(' ')[0]}</p>
                      <p className="text-[10px] capitalize mt-0.5 text-[var(--text-3)]">{user?.role ? getRoleLabel(user.role) : ''}</p>
                    </div>
                    <ChevronDown className={clsx('w-3.5 h-3.5 text-[var(--text-3)] transition-transform duration-200', userMenuOpen && 'rotate-180')} />
                  </button>

                  {/* User Dropdown */}
                  <AnimatePresence>
                    {userMenuOpen && (
                      <>
                        <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />
                        <motion.div
                          initial={{ opacity: 0, y: -6, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -6, scale: 0.96 }}
                          transition={{ duration: 0.15, ease: [0.25, 0.46, 0.45, 0.94] }}
                          className="absolute right-0 top-full mt-2 w-56 z-50 rounded-2xl p-1.5"
                          style={{
                            background: 'var(--sheet-bg)',
                            backdropFilter: 'blur(32px) saturate(200%)',
                            border: '1px solid var(--glass-border)',
                            boxShadow: 'var(--shadow-sheet)',
                          }}
                        >
                          {/* User info */}
                          <div className="px-3 py-2.5 mb-1 border-b" style={{ borderColor: 'var(--divider)' }}>
                            <p className="text-sm font-semibold truncate text-[var(--text-1)]">{user?.nama}</p>
                            <p className="text-xs truncate text-[var(--text-3)]">{user?.email}</p>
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

                          {user?.role !== 'pengunjung' && (
                            <>
                              <Link href="/my-tickets" onClick={() => setUserMenuOpen(false)}
                                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-all duration-150 text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--glass-bg)]">
                                <Ticket className="w-4 h-4 text-emerald-500" /> Tiket Saya
                              </Link>
                              <Link href="/wallet" onClick={() => setUserMenuOpen(false)}
                                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-all duration-150 text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--glass-bg)]">
                                <CreditCard className="w-4 h-4 text-amber-500" /> E-Wallet
                              </Link>
                            </>
                          )}

                          <div className="my-1 border-t" style={{ borderColor: 'var(--divider)' }} />

                          <button
                            onClick={() => { setUserMenuOpen(false); handleLogout(); }}
                            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-all duration-150 text-rose-500 hover:bg-[var(--state-danger-bg)]"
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
                    Daftar Gratis
                  </Link>
                </div>
              )}
            </div>

            {/* ─── Mobile Hamburger ─── */}
            <button
              className="md:hidden w-9 h-9 flex items-center justify-center rounded-xl transition-colors text-[var(--text-1)] hover:bg-[var(--glass-bg)]"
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
              style={{ background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)' }}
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
                borderLeft: '1px solid var(--glass-border)',
                boxShadow: 'var(--shadow-sheet)',
                backdropFilter: 'blur(32px) saturate(200%)',
              }}
            >
              {/* Header */}
              <div className="flex items-center justify-between p-5 border-b" style={{ borderColor: 'var(--divider)' }}>
                <Link href="/" className="flex items-center gap-2" onClick={() => setMobileOpen(false)}>
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center text-white"
                    style={{ background: 'var(--brand-gradient)' }}>
                    <Ticket className="w-3.5 h-3.5" />
                  </div>
                  <span className="font-bold text-[var(--text-1)]">
                    Synapse<span className="text-brand-500">Tick</span>
                  </span>
                </Link>
                <button
                  onClick={() => setMobileOpen(false)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors text-[var(--text-3)] hover:text-[var(--text-1)] hover:bg-[var(--glass-bg)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* User Card */}
              {isAuthenticated && (
                <div className="p-4 m-4 mb-0 rounded-2xl"
                  style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)' }}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
                      style={{ background: 'var(--brand-gradient)' }}>
                      {userInitial}
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-[var(--text-1)]">{user?.nama}</p>
                      <p className="text-xs text-[var(--text-3)]">{user?.role ? getRoleLabel(user.role) : ''}</p>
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

                {isAuthenticated && dashboardItems.length > 0 && (
                  <>
                    <div className="pt-3 pb-1 px-4">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-3)]">Dashboard</p>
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
                {mounted && (
                  <button
                    onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                    className="flex items-center gap-3 w-full px-4 py-2.5 rounded-xl text-sm transition-all duration-150 text-[var(--text-2)] hover:bg-[var(--glass-bg)] hover:text-[var(--text-1)]"
                  >
                    {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                    {theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
                  </button>
                )}
                {isAuthenticated ? (
                  <button
                    onClick={() => { setMobileOpen(false); handleLogout(); }}
                    className="flex items-center gap-3 w-full px-4 py-2.5 rounded-xl text-sm transition-all duration-150 text-rose-500 hover:bg-[var(--state-danger-bg)]"
                  >
                    <LogOut className="w-4 h-4" /> Keluar
                  </button>
                ) : (
                  <div className="flex flex-col gap-2">
                    <Link href="/login" onClick={() => setMobileOpen(false)} className="btn-glass w-full justify-center">Masuk</Link>
                    <Link href="/register" onClick={() => setMobileOpen(false)} className="btn-primary w-full justify-center">
                      <Zap className="w-4 h-4" /> Daftar Gratis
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
