'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ticketAPI, walletAPI } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { useMounted } from '@/lib/hooks/useMounted';
import {
  Ticket,
  Wallet,
  Calendar,
  MapPin,
  QrCode,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  ChevronRight,
  PlusCircle,
  Clock,
  Compass,
  CreditCard,
  History
} from 'lucide-react';
import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import Link from 'next/link';
import { motion } from 'framer-motion';
import DashboardShell, { DashboardNavItem } from '@/components/layout/DashboardShell';
import Badge from '@/components/ui/Badge';

const pengunjungNavItems: DashboardNavItem[] = [
  { label: 'Ringkasan Akun', href: '/dashboard/pengunjung', icon: Sparkles },
  { label: 'Tiket Saya', href: '/my-tickets', icon: Ticket },
  { label: 'Dompet Cashless', href: '/wallet', icon: Wallet },
  { label: 'Katalog Acara', href: '/events', icon: Compass },
];

export default function PengunjungDashboard() {
  const router = useRouter();
  const { isAuthenticated, user: storedUser, loadFromStorage } = useAuthStore();
  const mounted = useMounted();
  const user = mounted ? storedUser : null; // sama dengan HTML server di render pertama
  const [tickets, setTickets] = useState<any[]>([]);
  const [wallet, setWallet] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  const fetchData = async () => {
    try {
      const [ticketsRes, walletRes] = await Promise.allSettled([
        ticketAPI.getMyTickets(),
        walletAPI.getBalance(),
      ]);

      if (ticketsRes.status === 'fulfilled') {
        setTickets(ticketsRes.value.data.data ?? []);
      }
      if (walletRes.status === 'fulfilled') {
        setWallet(walletRes.value.data.data);
      }
    } catch {
      // Graceful fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (!token && !isAuthenticated) {
        window.location.href = '/login';
        return;
      }
    }
    if (isAuthenticated) {
      fetchData();
    }
  }, [isAuthenticated]);

  const activeTickets = tickets.filter(
    (t) => t.status === 'lunas' || t.status === 'booking' || t.status === 'valid'
  );

  return (
    <DashboardShell
      title={`Halo, ${user?.nama?.split(' ')[0] || 'Pengunjung'}!`}
      subtitle="Selamat datang di Portal Pengunjung SynapseTick. Kelola e-tiket dan dompet cashless Anda dengan mudah."
      roleBadge="PENGUNJUNG VERIFIKASI"
      navItems={pengunjungNavItems}
      actions={
        <Link
          href="/events"
          className="px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-[#1A1300] text-xs font-bold transition-all shadow-md shadow-brand-500/25 flex items-center gap-1.5"
        >
          <Ticket className="w-3.5 h-3.5" /> Beli Tiket Acara
        </Link>
      }
    >
      <div className="space-y-8">
        
        {/* KPI Bento Grid (Glass Cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          
          {/* Cashless E-Wallet Card */}
          <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-xl p-6 shadow-sm flex flex-col justify-between gap-5 relative overflow-hidden group">
            <div className="absolute top-0 right-0 -mr-8 -mt-8 w-28 h-28 bg-emerald-500/10 rounded-full blur-xl group-hover:scale-110 transition-transform" />
            
            <div className="relative z-10 flex items-center justify-between">
              <span className="text-xs font-bold text-[hsl(var(--text-secondary))] uppercase tracking-wider flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                  <Wallet className="w-4 h-4" />
                </div>
                <span>Saldo Cashless</span>
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                Instant Pay
              </span>
            </div>

            <div className="relative z-10">
              <h3 className="text-2xl sm:text-3xl font-black text-[hsl(var(--text-primary))] tracking-tight">
                Rp {wallet?.saldo ? Number(wallet.saldo).toLocaleString('id-ID') : (wallet?.balance ? Number(wallet.balance).toLocaleString('id-ID') : '0')}
              </h3>
              <p className="text-xs text-[hsl(var(--text-muted))] mt-1">
                Siap dipakai di seluruh booth F&B dan merchandise
              </p>
            </div>

            <div className="relative z-10 pt-2 border-t border-[hsl(var(--border-subtle))]">
              <Link
                href="/wallet"
                className="w-full py-2.5 rounded-xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] hover:bg-[hsl(var(--bg-card))] text-xs font-bold text-[hsl(var(--text-primary))] transition-all flex items-center justify-center gap-1.5"
              >
                <PlusCircle className="w-3.5 h-3.5 text-brand-500" />
                <span>Top Up Saldo E-Wallet</span>
              </Link>
            </div>
          </div>

          {/* Active Tickets Count Card */}
          <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-xl p-6 shadow-sm flex flex-col justify-between gap-5 relative overflow-hidden group">
            <div className="absolute top-0 right-0 -mr-8 -mt-8 w-28 h-28 bg-brand-500/10 rounded-full blur-xl group-hover:scale-110 transition-transform" />
            
            <div className="relative z-10 flex items-center justify-between">
              <span className="text-xs font-bold text-[hsl(var(--text-secondary))] uppercase tracking-wider flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-brand-500/10 text-brand-500 flex items-center justify-center">
                  <Ticket className="w-4 h-4" />
                </div>
                <span>Tiket Aktif</span>
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-500 border border-brand-500/20">
                Gate Ready
              </span>
            </div>

            <div className="relative z-10">
              <h3 className="text-2xl sm:text-3xl font-black text-[hsl(var(--text-primary))] tracking-tight">
                {activeTickets.length} <span className="text-sm font-semibold text-[hsl(var(--text-muted))]">Tiket</span>
              </h3>
              <p className="text-xs text-[hsl(var(--text-muted))] mt-1">
                Dynamic QR siap diverifikasi di pintu masuk venue
              </p>
            </div>

            <div className="relative z-10 pt-2 border-t border-[hsl(var(--border-subtle))]">
              <Link
                href="/my-tickets"
                className="w-full py-2.5 rounded-xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] hover:bg-[hsl(var(--bg-card))] text-xs font-bold text-[hsl(var(--text-primary))] transition-all flex items-center justify-center gap-1.5"
              >
                <span>Lihat Koleksi Tiket</span>
                <ArrowRight className="w-3.5 h-3.5 text-brand-500" />
              </Link>
            </div>
          </div>

          {/* Event History Summary Card */}
          <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-xl p-6 shadow-sm flex flex-col justify-between gap-5 relative overflow-hidden group sm:col-span-2 lg:col-span-1">
            <div className="absolute top-0 right-0 -mr-8 -mt-8 w-28 h-28 bg-purple-500/10 rounded-full blur-xl group-hover:scale-110 transition-transform" />
            
            <div className="relative z-10 flex items-center justify-between">
              <span className="text-xs font-bold text-[hsl(var(--text-secondary))] uppercase tracking-wider flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-purple-500/10 text-purple-500 flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <span>Total Acara</span>
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-500 border border-purple-500/20">
                Lifetime
              </span>
            </div>

            <div className="relative z-10">
              <h3 className="text-2xl sm:text-3xl font-black text-[hsl(var(--text-primary))] tracking-tight">
                {tickets.length} <span className="text-sm font-semibold text-[hsl(var(--text-muted))]">Pesanan</span>
              </h3>
              <p className="text-xs text-[hsl(var(--text-muted))] mt-1">
                Event yang telah Anda pesan di SynapseTick
              </p>
            </div>

            <div className="relative z-10 pt-2 border-t border-[hsl(var(--border-subtle))]">
              <Link
                href="/events"
                className="w-full py-2.5 rounded-xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] hover:bg-[hsl(var(--bg-card))] text-xs font-bold text-[hsl(var(--text-primary))] transition-all flex items-center justify-center gap-1.5"
              >
                <span>Jelajahi Konser & Event</span>
                <ArrowRight className="w-3.5 h-3.5 text-brand-500" />
              </Link>
            </div>
          </div>

        </div>

        {/* Ready to Use Tickets Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-[hsl(var(--text-primary))] tracking-tight">
                Tiket Siap Digunakan
              </h2>
              <p className="text-xs text-[hsl(var(--text-secondary))]">
                Tunjukkan QR dinamis pada tiket saat Anda tiba di gerbang masuk venue
              </p>
            </div>
            {activeTickets.length > 0 && (
              <Link
                href="/my-tickets"
                className="text-xs font-bold text-brand-500 hover:underline flex items-center gap-1"
              >
                Lihat Semua ({activeTickets.length}) <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="h-44 rounded-3xl bg-[hsl(var(--bg-secondary))] animate-pulse" />
              <div className="h-44 rounded-3xl bg-[hsl(var(--bg-secondary))] animate-pulse" />
            </div>
          ) : activeTickets.length === 0 ? (
            <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-xl p-10 text-center space-y-4 shadow-sm">
              <div className="w-14 h-14 rounded-2xl bg-brand-500/10 text-brand-500 flex items-center justify-center mx-auto">
                <Ticket className="w-7 h-7" />
              </div>
              <h4 className="text-sm font-bold text-[hsl(var(--text-primary))]">
                Belum Ada Tiket Acara Aktif
              </h4>
              <p className="text-xs text-[hsl(var(--text-secondary))] max-w-sm mx-auto leading-relaxed">
                Temukan konser musik spektakuler, workshop, atau festival favorit Anda dan amankan tiketnya sekarang.
              </p>
              <Link
                href="/events"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-[#1A1300] text-xs font-bold transition-all shadow-md shadow-brand-500/25"
              >
                <span>Jelajahi Event</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeTickets.slice(0, 4).map((t) => (
                <div
                  key={t.id}
                  className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-xl p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-sm hover:border-brand-500/40 transition-all group"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 text-[10px] font-bold border border-brand-500/20">
                        {t.seat?.kategori || 'VIP PASS'}
                      </span>
                      <span className="text-[10px] font-mono text-[hsl(var(--text-muted))]">
                        #{t.id.slice(0, 8)}
                      </span>
                    </div>

                    <h3 className="text-base font-black text-[hsl(var(--text-primary))] group-hover:text-brand-500 transition-colors line-clamp-1">
                      {t.event?.namaEvent || 'Event SynapseTick'}
                    </h3>

                    <div className="space-y-1.5 text-xs text-[hsl(var(--text-secondary))] pt-1">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-brand-500 flex-shrink-0" />
                        <span>
                          {t.event?.tanggal
                            ? format(new Date(t.event.tanggal), 'd MMMM yyyy, HH:mm', { locale: localeId }) + ' WIB'
                            : 'Tanggal Belum Ditetapkan'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                        <span className="truncate">{t.event?.lokasi || 'Venue Event'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[hsl(var(--border-subtle))] flex items-center justify-between gap-3">
                    <span className="text-[11px] font-bold text-emerald-500 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> Dynamic QR Ready
                    </span>
                    <Link
                      href={`/tickets/${t.id}`}
                      className="px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-[#1A1300] text-xs font-bold transition-all shadow-md shadow-brand-500/20 flex items-center gap-1.5"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Buka QR Gate</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </DashboardShell>
  );
}
