'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { adminAPI } from '@/lib/api';
import {
  ShieldAlert,
  TrendingUp,
  Users,
  Building2,
  Ticket,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  RefreshCw,
  DollarSign,
  Filter,
  ShieldCheck,
  FileText
} from 'lucide-react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import DashboardShell, { DashboardNavItem } from '@/components/layout/DashboardShell';

interface PayoutRequest {
  id: string;
  organizerName: string;
  organizerEmail: string;
  nominal: number;
  bankName: string;
  accountNumber: string;
  accountName: string;
  status: 'pending' | 'approved' | 'rejected';
  note?: string | null;
  createdAt: string;
}

interface OrganizerKycItem {
  id: string;
  userId: string;
  namaPerusahaan: string;
  nib: string;
  npwpPerusahaan: string;
  penanggungJawab?: string;
  kycStatus: 'pending' | 'verified' | 'rejected' | 'unverified';
  rejectionReason?: string;
  createdAt: string;
  user?: {
    id: string;
    nama: string;
    email: string;
    noHp?: string;
  };
}

interface TenantUser {
  id: string;
  nama: string;
  email: string;
  role: string;
  isKycVerified: boolean;
  organizerNamaPerusahaan?: string | null;
  organizerKycStatus?: string | null;
  totalTickets: number;
  totalEvents: number;
  totalTransactions: number;
  createdAt: string;
}

const adminNavItems: DashboardNavItem[] = [
  { label: 'SaaS Governance', href: '/dashboard/admin', icon: ShieldAlert },
  { label: 'Katalog Acara', href: '/events', icon: Ticket },
];

export default function SuperAdminDashboard() {
  const router = useRouter();
  const { isAuthenticated, user, loadFromStorage } = useAuthStore();

  // ── State Declarations ──
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [totalGmv, setTotalGmv] = useState(0);
  const [saasFeeRevenue, setSaasFeeRevenue] = useState(0);
  const [organizerKycs, setOrganizerKycs] = useState<OrganizerKycItem[]>([]);
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);
  const [kycLoading, setKycLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved'>('all');
  const [userSearch, setUserSearch] = useState('');
  const [users, setUsers] = useState<TenantUser[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);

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
    if (isAuthenticated) {
      fetchData();
    }
  }, [isAuthenticated]);

  /* ── Map real API responses to local shapes ── */
  const mapWithdrawal = (w: any): PayoutRequest => ({
    id: w.id,
    organizerName: w.user?.nama || 'Organizer',
    organizerEmail: w.user?.email || '-',
    nominal: Number(w.jumlah || 0),
    bankName: w.bankName,
    accountNumber: w.accountNumber,
    accountName: w.accountName,
    status: w.status,
    note: w.note ?? null,
    createdAt: w.createdAt,
  });

  const mapUser = (u: any): TenantUser => ({
    id: u.id,
    nama: u.nama,
    email: u.email,
    role: u.role,
    isKycVerified: Boolean(u.isKycVerified),
    organizerNamaPerusahaan: u.organizerProfile?.namaPerusahaan ?? null,
    organizerKycStatus: u.organizerProfile?.kycStatus ?? null,
    totalTickets: u._count?.tickets ?? 0,
    totalEvents: u._count?.events ?? 0,
    totalTransactions: u._count?.transactions ?? 0,
    createdAt: u.createdAt,
  });

  const fetchData = async () => {
    setIsRefreshing(true);
    try {
      const [adminRes, kycRes, withdrawalsRes, usersRes] = await Promise.allSettled([
        adminAPI.getDashboard(),
        adminAPI.getOrganizerKycList(),
        adminAPI.getAllWithdrawals({ limit: 50 }),
        adminAPI.getUsers({ limit: 100 }),
      ]);

      if (adminRes.status === 'fulfilled') {
        const summary = adminRes.value.data?.data?.summary || {};
        const rev = Number(summary.totalRevenue || 0);
        setTotalGmv(rev);
        setSaasFeeRevenue(rev * 0.05);
      }

      if (kycRes.status === 'fulfilled' && kycRes.value.data?.data) {
        setOrganizerKycs(kycRes.value.data.data);
      }

      if (withdrawalsRes.status === 'fulfilled' && withdrawalsRes.value.data?.data) {
        setPayouts(withdrawalsRes.value.data.data.map(mapWithdrawal));
      }

      if (usersRes.status === 'fulfilled' && usersRes.value.data?.data) {
        setUsers(usersRes.value.data.data.map(mapUser));
        setTotalUsers(usersRes.value.data.pagination?.total ?? usersRes.value.data.data.length);
      }
    } catch {
      toast.error('Gagal memuat data governance.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleApproveKyc = async (kycId: string) => {
    setKycLoading(true);
    try {
      await adminAPI.verifyOrganizerKyc(kycId, { action: 'verified' });
      toast.success('Legalitas Organizer berhasil disetujui (DISETUJUI) & akun terverifikasi!');
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal memproses persetujuan KYC.');
    } finally {
      setKycLoading(false);
    }
  };

  const handleRejectKyc = async (kycId: string) => {
    const reason = prompt('Masukkan alasan penolakan dokumen legalitas:');
    if (!reason) return;

    setKycLoading(true);
    try {
      await adminAPI.verifyOrganizerKyc(kycId, { action: 'rejected', rejectionReason: reason });
      toast.error('Legalitas Organizer telah ditolak.');
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal memproses penolakan.');
    } finally {
      setKycLoading(false);
    }
  };

  const handleApprovePayout = async (payoutId: string) => {
    setActionLoading(payoutId);
    try {
      await adminAPI.processWithdrawal(payoutId, { action: 'approved' });
      toast.success(`Pencairan dana ${payoutId} disetujui.`);
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal menyetujui pencairan.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectPayout = async (payoutId: string) => {
    const note = prompt('Masukkan alasan penolakan pencairan dana:');
    setActionLoading(payoutId);
    try {
      await adminAPI.processWithdrawal(payoutId, {
        action: 'rejected',
        note: note || undefined,
      });
      toast.success(`Pencairan dana ${payoutId} telah ditolak.`);
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gagal menolak pencairan.');
    } finally {
      setActionLoading(null);
    }
  };

  const filteredPayouts = payouts.filter((p) => {
    if (filterStatus === 'pending') return p.status === 'pending';
    if (filterStatus === 'approved') return p.status === 'approved';
    return true;
  });

  // Cari di server, supaya akun di luar 100 terbaru tetap ketemu.
  const [searchResult, setSearchResult] = useState<TenantUser[] | null>(null);
  useEffect(() => {
    const q = userSearch.trim();
    if (!q) {
      setSearchResult(null);
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      adminAPI
        .getUsers({ limit: 100, search: q })
        .then((res) => active && setSearchResult((res.data?.data || []).map(mapUser)))
        .catch(() => active && toast.error('Pencarian pengguna gagal.'));
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userSearch]);
  const filteredUsers = searchResult ?? users;

  return (
    <DashboardShell
      title="Admin platform"
      subtitle="Pantau transaksi dan setujui dokumen legalitas penyelenggara."
      roleBadge="PLATFORM SUPER ADMIN"
      navItems={adminNavItems}
      actions={
        <button
          onClick={fetchData}
          disabled={isRefreshing}
          className="btn-glass btn-sm"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-accent-ink' : ''}`} />
          <span>{isRefreshing ? 'Memperbarui...' : 'Segarkan Data'}</span>
        </button>
      }
    >
      <div className="space-y-8">
        
        {/* KPI Grid (Frosted Glass) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="frosted-glass p-5 space-y-3">
            <div className="flex items-center justify-between text-[var(--text-3)]">
              <span className="text-[11px] font-bold ">Total GMV Penjualan</span>
              <div className="p-2.5 rounded-2xl clear-glass text-accent-ink">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-xl xl:text-[1.35rem] font-bold whitespace-nowrap text-zinc-900 dark:text-white tabular-nums">
                Rp {totalGmv.toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-[var(--text-3)] mt-1">Volume perputaran tiket nasional</p>
            </div>
          </div>

          <div className="frosted-glass p-5 space-y-3">
            <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400">
              <span className="text-[11px] font-bold ">Komisi SaaS (5%)</span>
              <div className="p-2.5 rounded-2xl clear-glass text-emerald-700 dark:text-emerald-400">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-xl xl:text-[1.35rem] font-bold whitespace-nowrap text-emerald-700 dark:text-emerald-400 tabular-nums">
                Rp {saasFeeRevenue.toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-[var(--text-3)] mt-1">Net profit platform SynapseTick</p>
            </div>
          </div>

          <div className="frosted-glass p-5 space-y-3">
            <div className="flex items-center justify-between text-amber-700 dark:text-amber-400">
              <span className="text-[11px] font-bold ">Verifikasi Legalitas</span>
              <div className="p-2.5 rounded-2xl clear-glass text-amber-700 dark:text-amber-400">
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-xl xl:text-[1.35rem] font-bold whitespace-nowrap text-amber-700 dark:text-amber-400 tabular-nums">
                {organizerKycs.filter((k) => k.kycStatus === 'pending').length}{' '}
                <span className="text-sm font-semibold">Pending</span>
              </p>
              <p className="text-[11px] text-[var(--text-3)] mt-1">NIB & NPWP Promotor Baru</p>
            </div>
          </div>

          <div className="frosted-glass p-5 space-y-3">
            <div className="flex items-center justify-between text-accent-ink">
              <span className="text-[11px] font-bold ">Total User & Tenant</span>
              <div className="p-2.5 rounded-2xl clear-glass text-accent-ink">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-xl xl:text-[1.35rem] font-bold whitespace-nowrap text-zinc-900 dark:text-white tabular-nums">
                {totalUsers.toLocaleString('id-ID')} <span className="text-sm font-semibold">Akun</span>
              </p>
              <p className="text-[11px] text-[var(--text-3)] mt-1">Multi-tenant 5 roles aktif</p>
            </div>
          </div>
        </div>

        {/* Section 1: LIVE Organizer KYC Approval Table */}
        <div className="frosted-glass p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-accent-ink" />
                <span>Persetujuan Legalitas Penyelenggara (KYC Organizer)</span>
              </h3>
              <p className="text-xs text-[var(--text-3)] mt-0.5">
                Verifikasi NIB & NPWP legalitas promotor acara agar dapat membuat dan merilis tiket konser
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-black/[0.06] dark:border-white/[0.08] text-[var(--text-3)] font-bold ">
                  <th className="py-3 px-3">Nama Perusahaan</th>
                  <th className="py-3 px-3">Email Akun</th>
                  <th className="py-3 px-3">Legalitas (NIB & NPWP)</th>
                  <th className="py-3 px-3">Penanggung Jawab</th>
                  <th className="py-3 px-3">Status Verifikasi</th>
                  <th className="py-3 px-3 text-right">Tindakan Super Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.06]">
                {organizerKycs.map((kyc) => (
                  <tr key={kyc.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors">
                    <td className="py-3.5 px-3">
                      <p className="font-bold text-zinc-900 dark:text-white">{kyc.namaPerusahaan}</p>
                      <p className="text-[11px] text-[var(--text-3)]">ID: {kyc.id.slice(0, 8)}...</p>
                    </td>
                    <td className="py-3.5 px-3 text-zinc-500 dark:text-zinc-400">
                      {kyc.user?.email || 'organizer@synapsetick.com'}
                    </td>
                    <td className="py-3.5 px-3 font-mono text-zinc-600 dark:text-zinc-300">
                      <p>NIB: {kyc.nib}</p>
                      <p className="text-[11px] text-[var(--text-3)]">NPWP: {kyc.npwpPerusahaan}</p>
                    </td>
                    <td className="py-3.5 px-3 text-zinc-600 dark:text-zinc-300">
                      {kyc.penanggungJawab || kyc.user?.nama || '-'}
                    </td>
                    <td className="py-3.5 px-3">
                      {kyc.kycStatus === 'verified' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold border border-emerald-500/20">
                          <CheckCircle2 className="w-3 h-3" /> TERVERIFIKASI
                        </span>
                      )}
                      {kyc.kycStatus === 'pending' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[10px] font-bold border border-amber-500/20">
                          <Clock className="w-3 h-3" /> MENUNGGU APPROVAL
                        </span>
                      )}
                      {kyc.kycStatus === 'rejected' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-rose-500/10 text-rose-700 dark:text-rose-400 text-[10px] font-bold border border-rose-500/20">
                          <XCircle className="w-3 h-3" /> DITOLAK
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      {kyc.kycStatus === 'pending' ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleApproveKyc(kyc.id)}
                            disabled={kycLoading}
                            className="btn-primary btn-sm text-[11px] py-1 px-3 shadow-sm"
                          >
                            Setujui (Approve)
                          </button>
                          <button
                            onClick={() => handleRejectKyc(kyc.id)}
                            disabled={kycLoading}
                            className="btn-glass btn-sm text-rose-700 dark:text-rose-400 text-[11px] py-1 px-3"
                          >
                            Tolak
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-[var(--text-3)] italic">Selesai Diverifikasi</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 2: Payout Approvals */}
        <div className="frosted-glass p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                <span>Pencairan Dana Penjualan Tiket (Withdrawals)</span>
              </h3>
              <p className="text-xs text-[var(--text-3)] mt-0.5">
                Verifikasi rekening bank dan transfer saldo penjualan promotor
              </p>
            </div>

            <div className="flex items-center gap-1.5 p-1 rounded-2xl clear-glass">
              {(['all', 'pending', 'approved'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setFilterStatus(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all capitalize ${
                    filterStatus === st
                      ? 'bg-indigo-500 text-[#3a0f34] shadow-sm'
                      : 'text-[var(--text-3)] hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  {st === 'all' ? 'Semua' : st === 'pending' ? 'Pending' : 'Selesai'}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-black/[0.06] dark:border-white/[0.08] text-[var(--text-3)] font-bold ">
                  <th className="py-3 px-3">Ref ID</th>
                  <th className="py-3 px-3">Nama Organizer</th>
                  <th className="py-3 px-3">Bank & No Rekening</th>
                  <th className="py-3 px-3">Nominal Penarikan</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Tindakan Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.06]">
                {filteredPayouts.map((item) => (
                  <tr key={item.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors">
                    <td className="py-3.5 px-3 font-mono font-bold text-accent-ink">{item.id}</td>
                    <td className="py-3.5 px-3">
                      <p className="font-bold text-zinc-900 dark:text-white">{item.organizerName}</p>
                      <p className="text-[11px] text-[var(--text-3)]">{item.organizerEmail}</p>
                    </td>
                    <td className="py-3.5 px-3">
                      <p className="font-bold text-zinc-900 dark:text-white">{item.bankName}</p>
                      <p className="text-[11px] text-[var(--text-3)]">{item.accountNumber} a.n {item.accountName}</p>
                    </td>
                    <td className="py-3.5 px-3 font-bold font-mono text-emerald-700 dark:text-emerald-400 text-sm">
                      Rp {Number(item.nominal).toLocaleString('id-ID')}
                    </td>
                    <td className="py-3.5 px-3">
                      {item.status === 'approved' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold border border-emerald-500/20">
                          <CheckCircle2 className="w-3 h-3" /> DISETUJUI
                        </span>
                      )}
                      {item.status === 'pending' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[10px] font-bold border border-amber-500/20">
                          <Clock className="w-3 h-3" /> MENUNGGU
                        </span>
                      )}
                      {item.status === 'rejected' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-red-500/10 text-red-700 dark:text-red-400 text-[10px] font-bold border border-red-500/20">
                          <XCircle className="w-3 h-3" /> DITOLAK
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      {item.status === 'pending' ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleApprovePayout(item.id)}
                            disabled={actionLoading === item.id}
                            className="btn-primary btn-sm text-[11px] py-1 px-3 shadow-sm"
                          >
                            {actionLoading === item.id ? 'Memproses...' : 'Setujui'}
                          </button>
                          <button
                            onClick={() => handleRejectPayout(item.id)}
                            disabled={actionLoading === item.id}
                            className="btn-glass btn-sm text-red-700 dark:text-red-400 text-[11px] py-1 px-3"
                          >
                            Tolak
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-[var(--text-3)] italic">Tindakan Selesai</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 3: User & Multi-Tenant Management */}
        <div className="frosted-glass p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-accent-ink" />
                <span>Otorisasi & Manajemen Akun Tenant</span>
              </h3>
              <p className="text-xs text-[var(--text-3)] mt-0.5">
                Daftar seluruh akun pengguna beserta peran, status legalitas, dan aktivitasnya
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-[var(--text-3)]" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Cari pengguna, email, role..."
                className="input-field pl-10 text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-black/[0.06] dark:border-white/[0.08] text-[var(--text-3)] font-bold ">
                  <th className="py-3 px-3">Nama Pengguna</th>
                  <th className="py-3 px-3">Email</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3">Legalitas / Organizer</th>
                  <th className="py-3 px-3">Aktivitas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.06]">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors">
                    <td className="py-3.5 px-3 font-bold text-zinc-900 dark:text-white">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-xl clear-glass text-accent-ink font-bold text-xs flex items-center justify-center">
                          {u.nama.charAt(0)}
                        </div>
                        <span>{u.nama}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-zinc-500 dark:text-zinc-400">{u.email}</td>
                    <td className="py-3.5 px-3">
                      <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold border bg-indigo-500/10 text-accent-ink border-indigo-500/20">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">
                      {u.role === 'organizer' ? (
                        <div>
                          <p className="font-semibold text-zinc-700 dark:text-zinc-200 text-[11px]">
                            {u.organizerNamaPerusahaan || '-'}
                          </p>
                          <p className="text-[10px] text-[var(--text-3)]">
                            KYC:{' '}
                            {u.organizerKycStatus === 'verified' ? (
                              <span className="text-emerald-700 dark:text-emerald-400 font-bold">Terverifikasi</span>
                            ) : u.organizerKycStatus === 'pending' ? (
                              <span className="text-amber-700 dark:text-amber-400 font-bold">Pending</span>
                            ) : u.organizerKycStatus === 'rejected' ? (
                              <span className="text-rose-700 dark:text-rose-400 font-bold">Ditolak</span>
                            ) : (
                              <span className="text-[var(--text-3)]">Belum mengajui</span>
                            )}
                          </p>
                        </div>
                      ) : (
                        <span className="text-[11px]">
                          {u.isKycVerified ? (
                            <span className="text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> KYC Terverifikasi
                            </span>
                          ) : (
                            <span className="text-[var(--text-3)]">Belum verifikasi KYC</span>
                          )}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="text-[11px] text-zinc-500 dark:text-zinc-400 space-y-0.5">
                        <p>{u.totalTickets} tiket · {u.totalEvents} event</p>
                        <p>{u.totalTransactions} transaksi</p>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </DashboardShell>
  );
}
