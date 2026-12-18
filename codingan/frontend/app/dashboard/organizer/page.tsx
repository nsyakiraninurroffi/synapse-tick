'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { analyticsAPI, eventAPI, refundAPI } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import {
  TrendingUp,
  Ticket,
  DollarSign,
  Plus,
  RefreshCw,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  BarChart3,
  Users,
  ArrowRight,
  Gift,
  Sparkles,
  ArrowUpRight,
  Layers,
  Search,
  AlertCircle,
  ShieldCheck,
  FileSpreadsheet,
  FileText,
  Download,
  Loader2
} from 'lucide-react';

import { format } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { SkeletonStatCard } from '@/components/ui/Skeleton';
import { toast } from 'sonner';
import DashboardShell, { DashboardNavItem } from '@/components/layout/DashboardShell';

interface DashboardStats {
  totalEvents: number;
  totalTicketsSold: number;
  totalRevenue: number;
  totalCheckIns: number;
}

const organizerNavItems: DashboardNavItem[] = [
  { label: 'Overview Event', href: '/dashboard/organizer', icon: BarChart3 },
  { label: 'Paket & Langganan (SaaS)', href: '/dashboard/organizer/subscription', icon: ShieldCheck },
  { label: 'Tarik Dana Penjualan', href: '/dashboard/organizer/withdrawal', icon: DollarSign },
  { label: 'Manajemen Promo', href: '/dashboard/organizer/promo', icon: Gift },
  { label: 'Buat Event Baru', href: '/events/create', icon: Plus },
];

export default function OrganizerDashboard() {
  const router = useRouter();
  const { isAuthenticated, user, loadFromStorage } = useAuthStore();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [refundData, setRefundData] = useState<{ totalRefundCount: number; totalRefundAmount: number; refunds: any[] }>({
    totalRefundCount: 0,
    totalRefundAmount: 0,
    refunds: [],
  });
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [exportingCsv, setExportingCsv] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingEventId, setExportingEventId] = useState<string | null>(null);

  const handleExportCsv = async (eventId?: string) => {
    if (eventId) setExportingEventId(eventId);
    else setExportingCsv(true);
    const toastId = toast.loading('Menyiapkan file CSV/Excel...');
    try {
      const res = await analyticsAPI.exportCsv(eventId ? { eventId } : undefined);
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      const timestamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = eventId 
        ? `Laporan_Penjualan_Event_${eventId.slice(0, 8)}_${timestamp}.csv`
        : `Laporan_Penjualan_Semua_Event_${timestamp}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Laporan penjualan CSV berhasil diunduh!', { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error('Gagal mengekspor laporan CSV.', { id: toastId });
    } finally {
      setExportingCsv(false);
      setExportingEventId(null);
    }
  };

  const handleExportPdf = async (eventId?: string) => {
    setExportingPdf(true);
    const toastId = toast.loading('Menghasilkan dokumen Settlement PDF resmi...');
    try {
      const res = await analyticsAPI.exportPdf(eventId ? { eventId } : undefined);
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      const timestamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `Settlement_Report_SynapseTick_${timestamp}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Dokumen Settlement PDF resmi berhasil diunduh!', { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error('Gagal mengekspor settlement PDF.', { id: toastId });
    } finally {
      setExportingPdf(false);
    }
  };

  const fetchData = async () => {
    try {
      setIsRefreshing(true);
      const [dashRes, eventRes, refundRes] = await Promise.allSettled([
        analyticsAPI.getDashboard(),
        eventAPI.getMyEvents(),
        refundAPI.getOrganizerRefunds(),
      ]);
      if (dashRes.status === 'fulfilled') setStats(dashRes.value.data.data);
      if (eventRes.status === 'fulfilled') setEvents(eventRes.value.data.data || []);
      if (refundRes.status === 'fulfilled') setRefundData(refundRes.value.data.data || { totalRefundCount: 0, totalRefundAmount: 0, refunds: [] });
    } catch {
      toast.error('Gagal mengambil data dashboard organizer.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('token');
      if (!token && !isAuthenticated) {
        window.location.href = '/login';
        return;
      }
    }
    if (isAuthenticated && user?.role) {
      if (user.role !== 'organizer' && user.role !== 'admin' && user.role !== 'superadmin') {
        toast.error('Akses khusus penyelenggara acara (organizer).');
        router.replace('/');
        return;
      }
    }
    if (isAuthenticated) {
      fetchData();
    }
  }, [isAuthenticated, user, router]);

  const handleTogglePublish = async (eventId: string) => {
    try {
      await eventAPI.togglePublish(eventId);
      toast.success('Status visibilitas event berhasil diperbarui.');
      fetchData();
    } catch {
      toast.error('Gagal memperbarui status publikasi.');
    }
  };

  const filteredEvents = events.filter((e) =>
    e.namaEvent?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <DashboardShell
        title="Dashboard Penyelenggara Event"
        subtitle="Memuat metrik analitik dan data penjualan..."
        roleBadge="ORGANIZER HUB"
        navItems={organizerNavItems}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[...Array(4)].map((_, i) => (
            <SkeletonStatCard key={i} />
          ))}
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      title={`Konsol Organizer: ${user?.nama || 'Penyelenggara'}`}
      subtitle="Pantau volume penjualan tiket, gate check-in, dan arus kas pendapatan secara langsung."
      roleBadge="ORGANIZER RESMI"
      navItems={organizerNavItems}
      actions={
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={fetchData}
            disabled={isRefreshing}
            className="p-2.5 rounded-xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 hover:bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--text-primary))] transition-all text-xs font-bold"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-brand-500' : ''}`} />
          </button>

          {/* Export CSV Button */}
          <button
            onClick={() => handleExportCsv()}
            disabled={exportingCsv}
            className="px-3.5 py-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm active:scale-95 disabled:opacity-60"
            title="Ekspor seluruh data penjualan ke Microsoft Excel / CSV"
          >
            {exportingCsv ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="w-4 h-4" />
            )}
            <span>Ekspor Excel/CSV</span>
          </button>

          {/* Export Settlement PDF Button */}
          <button
            onClick={() => handleExportPdf()}
            disabled={exportingPdf}
            className="px-3.5 py-2.5 rounded-xl border border-purple-500/30 bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm active:scale-95 disabled:opacity-60"
            title="Unduh Executive Settlement Report resmi format PDF"
          >
            {exportingPdf ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileText className="w-4 h-4" />
            )}
            <span>Settlement PDF</span>
          </button>

          <Link
            href="/events/create"
            className="px-4 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-[#1A1300] text-xs font-bold transition-all shadow-md shadow-brand-500/25 flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Event Baru</span>
          </Link>
        </div>
      }
    >
      <div className="space-y-8">
        
        {/* ── KYC Status Banner ── */}
        {user?.organizerProfile?.kycStatus && user.organizerProfile.kycStatus !== 'verified' && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-2xl border p-4 flex items-start gap-3 ${
              user.organizerProfile.kycStatus === 'pending'
                ? 'bg-amber-500/8 border-amber-500/20 text-amber-400'
                : user.organizerProfile.kycStatus === 'rejected'
                ? 'bg-rose-500/8 border-rose-500/20 text-rose-400'
                : 'bg-blue-500/8 border-blue-500/20 text-blue-400'
            }`}
          >
            <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
            <div className="space-y-1">
              <p className="text-sm font-semibold">
                {user.organizerProfile.kycStatus === 'pending'
                  ? 'Verifikasi Legalitas Sedang Diproses'
                  : user.organizerProfile.kycStatus === 'rejected'
                  ? 'Pengajuan Legalitas Ditolak'
                  : 'Lengkapi Data Legalitas Perusahaan'}
              </p>
              <p className="text-xs opacity-80">
                {user.organizerProfile.kycStatus === 'pending'
                  ? 'Dokumen NIB & NPWP perusahaan Anda sedang ditinjau oleh tim Super Admin. Anda tetap bisa mengakses dashboard, namun belum dapat membuat event baru.'
                  : user.organizerProfile.kycStatus === 'rejected'
                  ? 'Silakan perbaiki dokumen legalitas Anda dan ajukan ulang melalui halaman profil organizer.'
                  : 'Untuk mulai membuat dan mempublikasikan event, lengkapi data NIB & NPWP perusahaan Anda terlebih dahulu.'}
              </p>
            </div>
          </motion.div>
        )}


        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          
          {/* Revenue Card */}
          <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-xl p-5 shadow-sm space-y-3 relative overflow-hidden group">
            <div className="flex items-center justify-between text-[hsl(var(--text-secondary))]">
              <span className="text-[11px] font-bold uppercase tracking-wider">Total Pendapatan</span>
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-[hsl(var(--text-primary))] tracking-tight tabular-nums">
                Rp {Number(stats?.totalRevenue || 0).toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-[hsl(var(--text-muted))] mt-1 flex items-center gap-1">
                <TrendingUp className="w-3 h-3 text-emerald-500" />
                <span>Dari penjualan tiket terverifikasi</span>
              </p>
            </div>
          </div>

          {/* Tickets Sold Card */}
          <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-xl p-5 shadow-sm space-y-3 relative overflow-hidden group">
            <div className="flex items-center justify-between text-[hsl(var(--text-secondary))]">
              <span className="text-[11px] font-bold uppercase tracking-wider">Tiket Terjual</span>
              <div className="p-2.5 rounded-xl bg-brand-500/10 text-brand-500 border border-brand-500/20">
                <Ticket className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-[hsl(var(--text-primary))] tracking-tight tabular-nums">
                {(stats?.totalTicketsSold || 0).toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-[hsl(var(--text-muted))] mt-1">
                Total tiket seluruh acara aktif
              </p>
            </div>
          </div>

          {/* Gate Check-Ins */}
          <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-xl p-5 shadow-sm space-y-3 relative overflow-hidden group">
            <div className="flex items-center justify-between text-[hsl(var(--text-secondary))]">
              <span className="text-[11px] font-bold uppercase tracking-wider">Gate Check-Ins</span>
              <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-[hsl(var(--text-primary))] tracking-tight tabular-nums">
                {(stats?.totalCheckIns || 0).toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-[hsl(var(--text-muted))] mt-1">
                Pengunjung hadir di venue event
              </p>
            </div>
          </div>

          {/* Active Events */}
          <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-xl p-5 shadow-sm space-y-3 relative overflow-hidden group">
            <div className="flex items-center justify-between text-[hsl(var(--text-secondary))]">
              <span className="text-[11px] font-bold uppercase tracking-wider">Total Acara</span>
              <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-500 border border-purple-500/20">
                <Calendar className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-[hsl(var(--text-primary))] tracking-tight tabular-nums">
                {events.length}
              </p>
              <p className="text-[11px] text-[hsl(var(--text-muted))] mt-1">
                Event yang terdaftar di akun Anda
              </p>
            </div>
          </div>

        </div>

        {/* Action Highlights Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link
            href="/events/create"
            className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-xl p-5 hover:border-brand-500/40 transition-all flex items-center gap-4 group shadow-sm"
          >
            <div className="w-12 h-12 rounded-2xl bg-brand-500/10 border border-brand-500/20 text-brand-500 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
              <Plus className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-[hsl(var(--text-primary))] group-hover:text-brand-500 transition-colors">
                Publikasikan Event
              </h4>
              <p className="text-xs text-[hsl(var(--text-muted))] mt-0.5">
                Form pembuatan event cepat & intuitif
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-[hsl(var(--text-muted))] ml-auto group-hover:translate-x-1 transition-transform" />
          </Link>

          <Link
            href="/dashboard/organizer/withdrawal"
            className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-xl p-5 hover:border-emerald-500/40 transition-all flex items-center gap-4 group shadow-sm"
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-[hsl(var(--text-primary))] group-hover:text-emerald-500 transition-colors">
                Tarik Pendapatan
              </h4>
              <p className="text-xs text-[hsl(var(--text-muted))] mt-0.5">
                Cairkan saldo penjualan ke rekening bank
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-[hsl(var(--text-muted))] ml-auto group-hover:translate-x-1 transition-transform" />
          </Link>

          <Link
            href="/dashboard/organizer/promo"
            className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-xl p-5 hover:border-purple-500/40 transition-all flex items-center gap-4 group shadow-sm"
          >
            <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-500 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
              <Gift className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-[hsl(var(--text-primary))] group-hover:text-purple-500 transition-colors">
                Manajemen Promo
              </h4>
              <p className="text-xs text-[hsl(var(--text-muted))] mt-0.5">
                Buat kupon diskon untuk menarik pembeli
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-[hsl(var(--text-muted))] ml-auto group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {/* Events Table Container (Glassmorphism) */}
        <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-2xl p-6 sm:p-8 shadow-sm space-y-5">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-black text-[hsl(var(--text-primary))] tracking-tight">
                Daftar Acara & Penjualan
              </h3>
              <p className="text-xs text-[hsl(var(--text-secondary))]">
                Kelola status rilis dan akses grafik analitik tiap event
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[hsl(var(--text-muted))] absolute left-3.5 top-2.5" />
                <input
                  type="text"
                  placeholder="Cari nama event..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 pr-3.5 py-1.5 rounded-xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] text-xs text-[hsl(var(--text-primary))] placeholder:text-[hsl(var(--text-muted))] focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                />
              </div>
              <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-secondary))] border border-[hsl(var(--border-color))]">
                {filteredEvents.length} Event
              </span>
            </div>
          </div>

          {events.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-brand-500/10 text-brand-500 flex items-center justify-center mx-auto">
                <Calendar className="w-7 h-7" />
              </div>
              <h4 className="text-sm font-bold text-[hsl(var(--text-primary))]">
                Anda Belum Memiliki Event
              </h4>
              <p className="text-xs text-[hsl(var(--text-secondary))] max-w-sm mx-auto">
                Mulai langkah Anda dengan membuat event konser atau seminar pertama Anda sekarang.
              </p>
              <Link
                href="/events/create"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-[#1A1300] text-xs font-bold transition-all shadow-md shadow-brand-500/25"
              >
                <Plus className="w-4 h-4" />
                <span>Buat Event Pertama</span>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[hsl(var(--border-subtle))] text-[hsl(var(--text-muted))] font-bold uppercase tracking-wider">
                    <th className="py-3 px-4">Nama Acara</th>
                    <th className="py-3 px-4">Kategori</th>
                    <th className="py-3 px-4">Jadwal Event</th>
                    <th className="py-3 px-4">Terjual</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Aksi Cepat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[hsl(var(--border-subtle))]">
                  {filteredEvents.map((evt: any) => (
                    <tr
                      key={evt.id}
                      className="hover:bg-[hsl(var(--bg-secondary))]/50 transition-colors group"
                    >
                      <td className="py-4 px-4 font-bold text-[hsl(var(--text-primary))]">
                        <Link
                          href={`/event/${evt.id}`}
                          className="group-hover:text-brand-500 transition-colors line-clamp-1"
                        >
                          {evt.namaEvent}
                        </Link>
                      </td>

                      <td className="py-4 px-4">
                        <span className="px-2.5 py-0.5 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 text-[10px] font-bold border border-brand-500/20 capitalize">
                          {evt.kategoriEvent || 'Konser'}
                        </span>
                      </td>

                      <td className="py-4 px-4 text-[hsl(var(--text-secondary))]">
                        {evt.tanggal
                          ? format(new Date(evt.tanggal), 'd MMM yyyy', { locale: localeId })
                          : 'TBD'}
                      </td>

                      <td className="py-4 px-4 font-bold font-mono text-[hsl(var(--text-primary))]">
                        {evt._count?.tickets || 0} Tiket
                      </td>

                      <td className="py-4 px-4">
                        {evt.isPublished ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[10px] font-bold border border-emerald-500/20 flex items-center gap-1 w-fit">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Live
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-muted))] text-[10px] font-bold border border-[hsl(var(--border-color))] w-fit">
                            Draft
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/dashboard/organizer/analytics/${evt.id}`}
                            className="px-3 py-1.5 rounded-lg border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] hover:bg-[hsl(var(--bg-card))] text-[hsl(var(--text-primary))] font-bold text-[11px] transition-all flex items-center gap-1"
                          >
                            <BarChart3 className="w-3.5 h-3.5 text-brand-500" />
                            <span>Analitik</span>
                          </Link>

                          <button
                            onClick={() => handleExportCsv(evt.id)}
                            disabled={exportingEventId === evt.id}
                            className="px-2.5 py-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/5 hover:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold text-[11px] transition-all flex items-center gap-1"
                            title="Unduh daftar pembeli event ini (.csv)"
                          >
                            {exportingEventId === evt.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Download className="w-3.5 h-3.5" />
                            )}
                            <span>CSV</span>
                          </button>

                          <button
                            onClick={() => handleTogglePublish(evt.id)}
                            className="px-3 py-1.5 rounded-lg border border-[hsl(var(--border-color))] hover:bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--text-primary))] font-bold text-[11px] transition-all flex items-center gap-1"
                          >
                            {evt.isPublished ? (
                              <>
                                <EyeOff className="w-3.5 h-3.5 text-amber-500" />
                                <span>Draft</span>
                              </>
                            ) : (
                              <>
                                <Eye className="w-3.5 h-3.5 text-emerald-500" />
                                <span>Publikasikan</span>
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

        </div>

        {/* ── Section: Monitoring Refund Tiket Event ── */}
        <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-2xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[hsl(var(--border-subtle))] pb-4">
            <div>
              <div className="flex items-center gap-2 text-rose-500 font-bold text-sm">
                <Ticket className="w-4 h-4" />
                <span>Monitoring Pembatalan & Refund Tiket</span>
              </div>
              <p className="text-xs text-[hsl(var(--text-muted))] mt-1">
                Laporan tiket yang dibatalkan oleh pembeli dan dikembalikan ke saldo e-wallet.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-rose-500/10 text-rose-500 border border-rose-500/20">
                {refundData.totalRefundCount} Tiket Di-refund
              </span>
              <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                Rp {refundData.totalRefundAmount.toLocaleString('id-ID')}
              </span>
            </div>
          </div>

          {refundData.refunds.length === 0 ? (
            <div className="text-center py-8 space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <p className="text-sm font-bold text-[hsl(var(--text-primary))]">Belum Ada Pengajuan Refund</p>
              <p className="text-xs text-[hsl(var(--text-muted))]">Semua penjualan tiket berjalan optimal tanpa pembatalan.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[hsl(var(--border-subtle))] text-[hsl(var(--text-muted))] font-bold uppercase text-[10px]">
                    <th className="py-3 px-4">Event & Kategori</th>
                    <th className="py-3 px-4">Nama Pembeli</th>
                    <th className="py-3 px-4">Nominal</th>
                    <th className="py-3 px-4">Alasan Pembatalan</th>
                    <th className="py-3 px-4">Waktu Diproses</th>
                    <th className="py-3 px-4">Status Refund</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[hsl(var(--border-subtle))]">
                  {refundData.refunds.map((r: any) => (
                    <tr key={r.id} className="hover:bg-[hsl(var(--bg-secondary))]/50 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-[hsl(var(--text-primary))]">
                        <p>{r.event?.namaEvent}</p>
                        <span className="text-[10px] text-brand-500">{r.ticket?.seat?.kategori}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[hsl(var(--text-primary))]">{r.user?.nama}</p>
                        <p className="text-[10px] text-[hsl(var(--text-muted))]">{r.user?.email}</p>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-rose-500">
                        Rp {Number(r.nominal).toLocaleString('id-ID')}
                      </td>
                      <td className="py-3.5 px-4 text-[hsl(var(--text-secondary))] max-w-[200px] truncate" title={r.alasan}>
                        {r.alasan}
                      </td>
                      <td className="py-3.5 px-4 text-[hsl(var(--text-muted))]">
                        {r.processedAt ? format(new Date(r.processedAt), 'd MMM yyyy, HH:mm', { locale: localeId }) : '-'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-500 text-[10px] font-bold border border-emerald-500/20">
                          Selesai (E-Wallet)
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </DashboardShell>
  );
}
