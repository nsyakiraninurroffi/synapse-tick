'use client';

import { useState, useEffect } from 'react';
import { analyticsAPI } from '@/lib/api';
import {
  Wallet,
  Building2,
  ArrowDownRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  CreditCard,
  ShieldCheck,
  ArrowLeft,
  RefreshCw,
  Send,
  DollarSign,
  Gift,
  Plus,
  BarChart3
} from 'lucide-react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import DashboardShell, { DashboardNavItem } from '@/components/layout/DashboardShell';
import { useAuthStore } from '@/store/authStore';

interface WithdrawalRecord {
  id: string;
  nominal: number;
  bankName: string;
  accountNumber: string;
  accountName: string;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  createdAt: string;
  notes?: string;
}

const BANK_OPTIONS = [
  { id: 'bca', name: 'Bank Central Asia (BCA)' },
  { id: 'mandiri', name: 'Bank Mandiri' },
  { id: 'bri', name: 'Bank Rakyat Indonesia (BRI)' },
  { id: 'bni', name: 'Bank Negara Indonesia (BNI)' },
  { id: 'jago', name: 'Bank Jago' },
];

const organizerNavItems: DashboardNavItem[] = [
  { label: 'Overview Event', href: '/dashboard/organizer', icon: BarChart3 },
  { label: 'Paket & Langganan (SaaS)', href: '/dashboard/organizer/subscription', icon: ShieldCheck },
  { label: 'Tarik Dana Penjualan', href: '/dashboard/organizer/withdrawal', icon: DollarSign },
  { label: 'Manajemen Promo', href: '/dashboard/organizer/promo', icon: Gift },
  { label: 'Buat Event Baru', href: '/events/create', icon: Plus },
];

export default function OrganizerWithdrawalPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [availableBalance, setAvailableBalance] = useState(0);
  const [pendingWithdrawal, setPendingWithdrawal] = useState(0);
  const [withdrawnAmount, setWithdrawnAmount] = useState(0);

  // Form State
  const [amountInput, setAmountInput] = useState('');
  const [selectedBank, setSelectedBank] = useState('bca');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // History State
  const [history, setHistory] = useState<WithdrawalRecord[]>([]);

  // Auth & role guard: only organizers (and admins) may access
  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    } else if (!['organizer', 'admin', 'superadmin'].includes(user?.role ?? '')) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, user, router]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsRefreshing(true);
    try {
      const res = await analyticsAPI.getDashboard();
      const overview = res.data?.data?.overview || {};
      const rev = Number(overview.totalRevenue || 0);
      setTotalRevenue(rev);

      const savedHistory = localStorage.getItem('organizer_withdrawals');
      let records: WithdrawalRecord[] = [];
      if (savedHistory) {
        records = JSON.parse(savedHistory);
      } else {
        records = [
          {
            id: 'WD-8821',
            nominal: 5000000,
            bankName: 'Bank Central Asia (BCA)',
            accountNumber: '8830192811',
            accountName: 'Organizer Pro Indonesia',
            status: 'completed',
            createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
            notes: 'Transfer sukses via RTGS',
          },
        ];
        localStorage.setItem('organizer_withdrawals', JSON.stringify(records));
      }

      setHistory(records);

      const pendingSum = records
        .filter((r) => r.status === 'pending')
        .reduce((sum, r) => sum + r.nominal, 0);
      const completedSum = records
        .filter((r) => r.status === 'completed' || r.status === 'approved')
        .reduce((sum, r) => sum + r.nominal, 0);

      setPendingWithdrawal(pendingSum);
      setWithdrawnAmount(completedSum);
      setAvailableBalance(Math.max(0, rev - completedSum - pendingSum));
    } catch {
      toast.error('Gagal memuat saldo organizer.');
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleWithdraw = (e: React.FormEvent) => {
    e.preventDefault();
    const nominal = Number(amountInput);

    if (!nominal || nominal < 100000) {
      toast.error('Minimal penarikan dana adalah Rp 100.000');
      return;
    }

    if (nominal > availableBalance) {
      toast.error('Nominal melebihi saldo tersedia yang dapat ditarik.');
      return;
    }

    if (!accountNumber || !accountName) {
      toast.error('Lengkapi nomor dan nama pemilik rekening bank.');
      return;
    }

    setSubmitting(true);

    setTimeout(() => {
      const bankObj = BANK_OPTIONS.find((b) => b.id === selectedBank);
      const newRecord: WithdrawalRecord = {
        id: `WD-${Math.floor(1000 + Math.random() * 9000)}`,
        nominal,
        bankName: bankObj ? bankObj.name : selectedBank,
        accountNumber,
        accountName,
        status: 'pending',
        createdAt: new Date().toISOString(),
        notes: 'Permohonan penarikan sedang diverifikasi Admin',
      };

      const updatedHistory = [newRecord, ...history];
      setHistory(updatedHistory);
      localStorage.setItem('organizer_withdrawals', JSON.stringify(updatedHistory));

      setAvailableBalance((prev) => prev - nominal);
      setPendingWithdrawal((prev) => prev + nominal);

      setAmountInput('');
      setSubmitting(false);
      toast.success(`Pengajuan penarikan Rp ${nominal.toLocaleString('id-ID')} berhasil dibuat!`);
    }, 800);
  };

  return (
    <DashboardShell
      title="Pencairan Dana Penjualan Tiket"
      subtitle="Tarik saldo omzet tiket event ke rekening bank terdaftar dengan proses settlement instan."
      roleBadge="ORGANIZER HUB"
      navItems={organizerNavItems}
      actions={
        <button
          onClick={fetchData}
          disabled={isRefreshing}
          className="px-4 py-2.5 rounded-xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 hover:bg-[hsl(var(--bg-secondary))] text-xs font-bold text-[hsl(var(--text-secondary))] hover:text-[hsl(var(--text-primary))] transition-all flex items-center gap-2 shadow-sm"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-brand-500' : ''}`} />
          <span>{isRefreshing ? 'Sinkronisasi...' : 'Segarkan Saldo'}</span>
        </button>
      }
    >
      <div className="space-y-8">
        
        {/* KPI Balance Cards (Apple HIG Glassmorphism) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-xl p-5 shadow-sm space-y-3 relative overflow-hidden group">
            <div className="flex items-center justify-between text-[hsl(var(--text-secondary))]">
              <span className="text-[11px] font-bold uppercase tracking-wider">Total Omzet Tiket</span>
              <div className="p-2.5 rounded-xl bg-brand-500/10 text-brand-500 border border-brand-500/20">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-[hsl(var(--text-primary))] tracking-tight tabular-nums">
                Rp {totalRevenue.toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-[hsl(var(--text-muted))] mt-1">
                Kotor sebelum potongan penarikan
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-emerald-500/20 bg-emerald-500/5 backdrop-blur-xl p-5 shadow-sm space-y-3 relative overflow-hidden group">
            <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
              <span className="text-[11px] font-bold uppercase tracking-wider">Saldo Siap Ditarik</span>
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight tabular-nums">
                Rp {availableBalance.toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-[hsl(var(--text-muted))] mt-1">
                Bisa ditarik ke rekening kapan saja
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-amber-500/20 bg-amber-500/5 backdrop-blur-xl p-5 shadow-sm space-y-3 relative overflow-hidden group">
            <div className="flex items-center justify-between text-amber-600 dark:text-amber-400">
              <span className="text-[11px] font-bold uppercase tracking-wider">Sedang Diproses</span>
              <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400 tracking-tight tabular-nums">
                Rp {pendingWithdrawal.toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-[hsl(var(--text-muted))] mt-1">
                Menunggu validasi transfer bank
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-xl p-5 shadow-sm space-y-3 relative overflow-hidden group">
            <div className="flex items-center justify-between text-[hsl(var(--text-secondary))]">
              <span className="text-[11px] font-bold uppercase tracking-wider">Sudah Dicairkan</span>
              <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-black text-[hsl(var(--text-primary))] tracking-tight tabular-nums">
                Rp {withdrawnAmount.toLocaleString('id-ID')}
              </p>
              <p className="text-[11px] text-[hsl(var(--text-muted))] mt-1">
                Telah sukses masuk ke rekening bank
              </p>
            </div>
          </div>
        </div>

        {/* Main Grid: Form + History */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Withdrawal Form (Left) */}
          <div className="lg:col-span-5 rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-2xl p-6 sm:p-8 shadow-sm space-y-5">
            <div className="pb-4 border-b border-[hsl(var(--border-subtle))]">
              <h3 className="text-base font-bold text-[hsl(var(--text-primary))] flex items-center gap-2">
                <Send className="w-4 h-4 text-brand-500" />
                <span>Pengajuan Penarikan Saldo</span>
              </h3>
              <p className="text-xs text-[hsl(var(--text-muted))] mt-0.5">
                Pencairan dana diproses maksimal 1x24 jam kerja bank.
              </p>
            </div>

            <form onSubmit={handleWithdraw} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[hsl(var(--text-primary))]">
                  Nominal Penarikan (Rp) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-3 text-xs font-black text-[hsl(var(--text-muted))]">
                    Rp
                  </span>
                  <input
                    type="number"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    placeholder="1000000"
                    className="w-full pl-12 pr-4 py-3 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))] font-mono text-xs font-bold focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                    min={100000}
                    max={availableBalance}
                    required
                  />
                </div>
                <div className="flex justify-between text-[11px] text-[hsl(var(--text-muted))] pt-1">
                  <span>Min: Rp 100.000</span>
                  <button
                    type="button"
                    onClick={() => setAmountInput(String(availableBalance))}
                    className="text-brand-500 font-bold hover:underline"
                  >
                    Tarik Seluruh Saldo
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[hsl(var(--text-primary))]">
                  Pilih Bank Tujuan
                </label>
                <select
                  value={selectedBank}
                  onChange={(e) => setSelectedBank(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                >
                  {BANK_OPTIONS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[hsl(var(--text-primary))]">
                  Nomor Rekening Bank <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="Contoh: 8830192811"
                  className="w-full px-4 py-3 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))] font-mono text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[hsl(var(--text-primary))]">
                  Nama Pemilik Rekening <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="Sesuai pada buku tabungan"
                  className="w-full px-4 py-3 rounded-2xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-secondary))] text-[hsl(var(--text-primary))] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submitting || availableBalance < 100000}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-brand-500 to-indigo-600 hover:from-brand-600 hover:to-indigo-700 text-[#1A1300] font-extrabold text-xs shadow-xl shadow-brand-500/25 transition-all flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Memproses Pengajuan...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Kirim Pengajuan Penarikan</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* History Table (Right) */}
          <div className="lg:col-span-7 rounded-3xl border border-[hsl(var(--border-color))] bg-[hsl(var(--bg-card))]/80 backdrop-blur-2xl p-6 sm:p-8 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-[hsl(var(--border-subtle))]">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[hsl(var(--text-muted))]" />
                <h3 className="text-base font-bold text-[hsl(var(--text-primary))]">
                  Riwayat Pengajuan Pencairan
                </h3>
              </div>
              <span className="text-xs font-semibold text-[hsl(var(--text-muted))]">
                {history.length} Catatan
              </span>
            </div>

            {history.length === 0 ? (
              <div className="py-16 text-center space-y-2 text-[hsl(var(--text-muted))]">
                <AlertCircle className="w-10 h-10 mx-auto opacity-30" />
                <p className="font-bold text-xs">Belum Ada Riwayat Penarikan</p>
                <p className="text-[11px]">Ajukan penarikan pertama Anda menggunakan formulir di samping.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[hsl(var(--border-subtle))] text-[hsl(var(--text-muted))] font-bold uppercase tracking-wider">
                      <th className="py-3 px-3">ID Transaksi</th>
                      <th className="py-3 px-3">Bank Tujuan</th>
                      <th className="py-3 px-3">Nominal</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3">Tanggal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[hsl(var(--border-subtle))]">
                    {history.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-[hsl(var(--bg-secondary))]/50 transition-colors"
                      >
                        <td className="py-3.5 px-3 font-mono font-bold text-brand-600 dark:text-brand-400">
                          {item.id}
                        </td>

                        <td className="py-3.5 px-3">
                          <p className="font-bold text-[hsl(var(--text-primary))]">{item.bankName}</p>
                          <p className="text-[11px] text-[hsl(var(--text-muted))]">
                            {item.accountNumber} • {item.accountName}
                          </p>
                        </td>

                        <td className="py-3.5 px-3 font-bold font-mono text-emerald-500 text-sm">
                          Rp {item.nominal.toLocaleString('id-ID')}
                        </td>

                        <td className="py-3.5 px-3">
                          {item.status === 'completed' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[10px] font-bold border border-emerald-500/20">
                              <CheckCircle2 className="w-3 h-3" /> DICAIRKAN
                            </span>
                          )}
                          {item.status === 'pending' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-500 text-[10px] font-bold border border-amber-500/20">
                              <Clock className="w-3 h-3" /> DIPROSES
                            </span>
                          )}
                          {item.status === 'approved' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-500 text-[10px] font-bold border border-blue-500/20">
                              <CheckCircle2 className="w-3 h-3" /> DISETUJUI
                            </span>
                          )}
                          {item.status === 'rejected' && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-500/10 text-red-500 text-[10px] font-bold border border-red-500/20">
                              DITOLAK
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-3 text-[hsl(var(--text-muted))]">
                          {new Date(item.createdAt).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>

      </div>
    </DashboardShell>
  );
}
