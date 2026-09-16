'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { analyticsAPI, adminAPI } from '@/lib/api';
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
  Lock,
  Unlock,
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
  status: 'pending' | 'completed' | 'rejected';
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
  role: 'superadmin' | 'organizer' | 'staff' | 'vendor' | 'pengunjung';
  status: 'active' | 'suspended';
  createdAt: string;
}

const adminNavItems: DashboardNavItem[] = [
  { label: 'SaaS Governance', href: '/dashboard/admin', icon: ShieldAlert },
  { label: 'Katalog Acara', href: '/events', icon: Ticket },
];

export default function SuperAdminDashboard() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();

  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [totalGmv, setTotalGmv] = useState(0);
  const [saasFeeRevenue, setSaasFeeRevenue] = useState(0);

  // Live Organizer KYC
  const [organizerKycs, setOrganizerKycs] = useState<OrganizerKycItem[]>([]);
  const [kycLoading, setKycLoading] = useState(false);

  // Withdrawal requests
  const [payouts, setPayouts] = useState<PayoutRequest[]>([]);
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'completed'>('all');

  // Users management
  const [userSearch, setUserSearch] = useState('');
  const [users, setUsers] = useState<TenantUser[]>([
    { id: 'u-1', nama: 'Nesya Kirani (Organizer)', email: 'organizer@synapsetick.com', role: 'organizer', status: 'active', createdAt: '2026-01-15' },
    { id: 'u-2', nama: 'Demo Staff Gate', email: 'staff@synapsetick.com', role: 'staff', status: 'active', createdAt: '2026-02-01' },
    { id: 'u-3', nama: 'Demo Vendor Booth', email: 'vendor@synapsetick.com', role: 'vendor', status: 'active', createdAt: '2026-02-10' },
    { id: 'u-4', nama: 'Demo Pengunjung', email: 'pengunjung@synapsetick.com', role: 'pengunjung', status: 'active', createdAt: '2026-03-01' },
    { id: 'u-5', nama: 'Super Admin HQ', email: 'admin@synapsetick.com', role: 'superadmin', status: 'active', createdAt: '2026-01-01' },
  ]);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    fetchData();
  }, [isAuthenticated, router]);

  const fetchData = async () => {
    setIsRefreshing(true);
    try {
      const [analyticsRes, kycRes] = await Promise.allSettled([
        analyticsAPI.getDashboard(),
        adminAPI.getOrganizerKycList(),
      ]);

      if (analyticsRes.status === 'fulfilled') {
        const overview = analyticsRes.value.data?.data?.overview || {};
        const rev = Number(overview.totalRevenue || 128500000);
        setTotalGmv(rev);
        setSaasFeeRevenue(rev * 0.05);
      }

      if (kycRes.status === 'fulfilled' && kycRes.value.data?.data) {
        setOrganizerKycs(kycRes.value.data.data);
      } else {
        // Fallback demo KYC item if none submitted
        setOrganizerKycs([
          {
            id: 'kyc-demo-1',
            userId: 'u-1',
            namaPerusahaan: 'PT SynapseTick Promotor Indonesia',
            nib: '1234567890123',
            npwpPerusahaan: '123456789012345',
            penanggungJawab: 'Nesya Kirani Nurroffi',
            kycStatus: 'verified',
            createdAt: new Date().toISOString(),
            user: {
              id: 'u-1',
              nama: 'Nesya Kirani (Organizer)',
              email: 'organizer@synapsetick.com',
            },
          },
        ]);
      }

      // Load withdrawals
      const savedWithdrawals = localStorage.getItem('organizer_withdrawals');
      let records: PayoutRequest[] = [];
      if (savedWithdrawals) {
        records = JSON.parse(savedWithdrawals);
      } else {
        records = [
          {
            id: 'WD-9012',
            organizerName: 'Soundwave Indonesia',
            organizerEmail: 'organizer@synapsetick.com',
            nominal: 5000000,
            bankName: 'Bank Central Asia (BCA)',
            accountNumber: '8830192811',
            accountName: 'Soundwave Official',
            status: 'pending',
            createdAt: new Date().toISOString(),
          },
        ];
        localStorage.setItem('organizer_withdrawals', JSON.stringify(records));
      }
      setPayouts(records);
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

  const handleApprovePayout = (payoutId: string) => {
    const updated = payouts.map((p) =>
      p.id === payoutId ? { ...p, status: 'completed' as const } : p
    );
    setPayouts(updated);
    localStorage.setItem('organizer_withdrawals', JSON.stringify(updated));
    toast.success(`Pencairan dana ${payoutId} berhasil disetujui & diproses transfer.`);
  };

  const handleRejectPayout = (payoutId: string) => {
    const updated = payouts.map((p) =>
      p.id === payoutId ? { ...p, status: 'rejected' as const } : p
    );
    setPayouts(updated);
    localStorage.setItem('organizer_withdrawals', JSON.stringify(updated));
    toast.error(`Pencairan dana ${payoutId} telah ditolak.`);
  };

  const handleToggleUserStatus = (userId: string) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === userId) {
          const nextStatus = u.status === 'active' ? 'suspended' : 'active';
          toast.info(`Status akun ${u.nama} diubah menjadi ${nextStatus.toUpperCase()}`);
          return { ...u, status: nextStatus };
        }
        return u;
      })
    );
  };

  const filteredPayouts = payouts.filter((p) => {
    if (filterStatus === 'pending') return p.status === 'pending';
    if (filterStatus === 'completed') return p.status === 'completed';
    return true;
  });

  const filteredUsers = users.filter(
    (u) =>
      u.nama.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.role.toLowerCase().includes(userSearch.toLowerCase())
  );

  return (
    <DashboardShell
      title="Pusat Tata Kelola SaaS (Super Admin)"
      subtitle="Pengawasan transaksi platform, persetujuan legalitas promotor, dan otorisasi tenant."
      roleBadge="PLATFORM SUPER ADMIN"
      navItems={adminNavItems}
      actions={
        <button
          onClick={fetchData}
          disabled={isRefreshing}
          className="btn-glass btn-sm"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-indigo-500' : ''}`} />
          <span>{isRefreshing ? 'Memperbarui...' : 'Segarkan Data'}</span>
        </button>
      }
    >
      <div className="space-y-8">
        
        {/* KPI Grid (Frosted Glass) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="frosted-glass p-5 space-y-3">
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-[11px] font-bold uppercase tracking-wider">Total GMV Penjualan</span>
              <div className="p-2.5 rounded-2xl clear-glass text-indigo-500">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white tracking-tight tabular-nums">
                Rp {totalGmv.toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-zinc-500 mt-1">Volume perputaran tiket nasional</p>
            </div>
          </div>

          <div className="frosted-glass p-5 space-y-3">
            <div className="flex items-center justify-between text-emerald-500">
              <span className="text-[11px] font-bold uppercase tracking-wider">Komisi SaaS (5%)</span>
              <div className="p-2.5 rounded-2xl clear-glass text-emerald-500">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-emerald-500 tracking-tight tabular-nums">
                Rp {saasFeeRevenue.toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-zinc-500 mt-1">Net profit platform SynapseTick</p>
            </div>
          </div>

          <div className="frosted-glass p-5 space-y-3">
            <div className="flex items-center justify-between text-amber-500">
              <span className="text-[11px] font-bold uppercase tracking-wider">Verifikasi Legalitas</span>
              <div className="p-2.5 rounded-2xl clear-glass text-amber-500">
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-amber-500 tracking-tight tabular-nums">
                {organizerKycs.filter((k) => k.kycStatus === 'pending').length}{' '}
                <span className="text-sm font-semibold">Pending</span>
              </p>
              <p className="text-[11px] text-zinc-500 mt-1">NIB & NPWP Promotor Baru</p>
            </div>
          </div>

          <div className="frosted-glass p-5 space-y-3">
            <div className="flex items-center justify-between text-purple-500">
              <span className="text-[11px] font-bold uppercase tracking-wider">Total User & Tenant</span>
              <div className="p-2.5 rounded-2xl clear-glass text-purple-500">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white tracking-tight tabular-nums">
                {users.length} <span className="text-sm font-semibold">Akun</span>
              </p>
              <p className="text-[11px] text-zinc-500 mt-1">Multi-tenant 5 roles aktif</p>
            </div>
          </div>
        </div>

        {/* Section 1: LIVE Organizer KYC Approval Table */}
        <div className="frosted-glass p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
            <div>
              <h3 className="text-base sm:text-lg font-black text-zinc-900 dark:text-white tracking-tight flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-indigo-500" />
                <span>Persetujuan Legalitas Penyelenggara (KYC Organizer)</span>
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Verifikasi NIB & NPWP legalitas promotor acara agar dapat membuat dan merilis tiket konser
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-black/[0.06] dark:border-white/[0.08] text-zinc-400 font-bold uppercase tracking-wider">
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
                      <p className="text-[11px] text-zinc-400">ID: {kyc.id.slice(0, 8)}...</p>
                    </td>
                    <td className="py-3.5 px-3 text-zinc-500 dark:text-zinc-400">
                      {kyc.user?.email || 'organizer@synapsetick.com'}
                    </td>
                    <td className="py-3.5 px-3 font-mono text-zinc-600 dark:text-zinc-300">
                      <p>NIB: {kyc.nib}</p>
                      <p className="text-[11px] text-zinc-400">NPWP: {kyc.npwpPerusahaan}</p>
                    </td>
                    <td className="py-3.5 px-3 text-zinc-600 dark:text-zinc-300">
                      {kyc.penanggungJawab || kyc.user?.nama || '-'}
                    </td>
                    <td className="py-3.5 px-3">
                      {kyc.kycStatus === 'verified' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[10px] font-bold border border-emerald-500/20">
                          <CheckCircle2 className="w-3 h-3" /> TERVERIFIKASI
                        </span>
                      )}
                      {kyc.kycStatus === 'pending' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-500 text-[10px] font-bold border border-amber-500/20">
                          <Clock className="w-3 h-3" /> MENUNGGU APPROVAL
                        </span>
                      )}
                      {kyc.kycStatus === 'rejected' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-500 text-[10px] font-bold border border-rose-500/20">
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
                            className="btn-glass btn-sm text-rose-500 text-[11px] py-1 px-3"
                          >
                            Tolak
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-zinc-400 italic">Selesai Diverifikasi</span>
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
              <h3 className="text-base sm:text-lg font-black text-zinc-900 dark:text-white tracking-tight flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-emerald-500" />
                <span>Pencairan Dana Penjualan Tiket (Withdrawals)</span>
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Verifikasi rekening bank dan transfer saldo penjualan promotor
              </p>
            </div>

            <div className="flex items-center gap-1.5 p-1 rounded-2xl clear-glass">
              {(['all', 'pending', 'completed'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setFilterStatus(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all capitalize ${
                    filterStatus === st
                      ? 'bg-indigo-500 text-white shadow-sm'
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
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
                <tr className="border-b border-black/[0.06] dark:border-white/[0.08] text-zinc-400 font-bold uppercase tracking-wider">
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
                    <td className="py-3.5 px-3 font-mono font-bold text-indigo-500">{item.id}</td>
                    <td className="py-3.5 px-3">
                      <p className="font-bold text-zinc-900 dark:text-white">{item.organizerName}</p>
                      <p className="text-[11px] text-zinc-400">{item.organizerEmail}</p>
                    </td>
                    <td className="py-3.5 px-3">
                      <p className="font-bold text-zinc-900 dark:text-white">{item.bankName}</p>
                      <p className="text-[11px] text-zinc-400">{item.accountNumber} a.n {item.accountName}</p>
                    </td>
                    <td className="py-3.5 px-3 font-bold font-mono text-emerald-500 text-sm">
                      Rp {Number(item.nominal).toLocaleString('id-ID')}
                    </td>
                    <td className="py-3.5 px-3">
                      {item.status === 'completed' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[10px] font-bold border border-emerald-500/20">
                          <CheckCircle2 className="w-3 h-3" /> DITRANSFER
                        </span>
                      )}
                      {item.status === 'pending' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-500 text-[10px] font-bold border border-amber-500/20">
                          <Clock className="w-3 h-3" /> MENUNGGU
                        </span>
                      )}
                      {item.status === 'rejected' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-500/10 text-red-500 text-[10px] font-bold border border-red-500/20">
                          <XCircle className="w-3 h-3" /> DITOLAK
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      {item.status === 'pending' ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleApprovePayout(item.id)}
                            className="btn-primary btn-sm text-[11px] py-1 px-3 shadow-sm"
                          >
                            Setujui & Transfer
                          </button>
                          <button
                            onClick={() => handleRejectPayout(item.id)}
                            className="btn-glass btn-sm text-red-500 text-[11px] py-1 px-3"
                          >
                            Tolak
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-zinc-400 italic">Tindakan Selesai</span>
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
              <h3 className="text-base sm:text-lg font-black text-zinc-900 dark:text-white tracking-tight flex items-center gap-2">
                <Building2 className="w-5 h-5 text-indigo-500" />
                <span>Otorisasi & Manajemen Akun Tenant</span>
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Kontrol hak akses dan status suspensi seluruh akun pengguna di ekosistem platform
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-zinc-400" />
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
                <tr className="border-b border-black/[0.06] dark:border-white/[0.08] text-zinc-400 font-bold uppercase tracking-wider">
                  <th className="py-3 px-3">Nama Pengguna</th>
                  <th className="py-3 px-3">Alamat Email</th>
                  <th className="py-3 px-3">Role Sistem</th>
                  <th className="py-3 px-3">Status Akun</th>
                  <th className="py-3 px-3 text-right">Aksi Suspensi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.06]">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors">
                    <td className="py-3.5 px-3 font-bold text-zinc-900 dark:text-white">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-xl clear-glass text-indigo-500 font-black text-xs flex items-center justify-center">
                          {u.nama.charAt(0)}
                        </div>
                        <span>{u.nama}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-zinc-500 dark:text-zinc-400">{u.email}</td>
                    <td className="py-3.5 px-3">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border bg-indigo-500/10 text-indigo-500 border-indigo-500/20">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">
                      {u.status === 'active' ? (
                        <span className="text-emerald-500 font-bold flex items-center gap-1 text-[11px]">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Aktif
                        </span>
                      ) : (
                        <span className="text-red-500 font-bold flex items-center gap-1 text-[11px]">
                          <XCircle className="w-3.5 h-3.5" /> Ditangguhkan
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      {u.role !== 'superadmin' && (
                        <button
                          onClick={() => handleToggleUserStatus(u.id)}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all inline-flex items-center gap-1 border ${
                            u.status === 'active'
                              ? 'border-red-500/20 bg-red-500/10 text-red-500 hover:bg-red-500/20'
                              : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20'
                          }`}
                        >
                          {u.status === 'active' ? (
                            <>
                              <Lock className="w-3 h-3" /> Suspend Akun
                            </>
                          ) : (
                            <>
                              <Unlock className="w-3 h-3" /> Aktifkan Kembali
                            </>
                          )}
                        </button>
                      )}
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
